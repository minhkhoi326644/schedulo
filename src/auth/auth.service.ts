import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as nodemailer from 'nodemailer';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto/password.dto';
import { UserDocument } from '../users/schemas/user.schema';

const AVATAR_PALETTE = [
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
];

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  private buildAuthResponse(user: UserDocument) {
    const payload = {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    };
    const accessToken = this.jwtService.sign(payload);
    return {
      user: user.toJSON(),
      accessToken,
    };
  }

  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email này đã được đăng ký');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const avatarColor =
      AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];

    const user = await this.usersService.create({
      fullName: dto.fullName.trim(),
      email: dto.email.toLowerCase().trim(),
      passwordHash,
      avatarColor,
    });

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmailWithPassword(dto.email);
    if (!user) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    return this.buildAuthResponse(user);
  }

  async getProfile(userId: string) {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Tài khoản không tồn tại');
    }
    return user.toJSON();
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const updated = await this.usersService.updateProfile(userId, dto);
    return updated.toJSON();
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.usersService.findByEmail(email);

    // Avoid leaking whether email exists in production
    if (!user) {
      return {
        sent: true,
        message:
          'Nếu email tồn tại trong hệ thống, mã xác nhận 6 số đã được gửi.',
      };
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await this.usersService.setResetOtp(user._id.toString(), otpHash, expiresAt);

    const smtpHost = this.configService.get<string>('SMTP_HOST');
    const smtpUser = this.configService.get<string>('SMTP_USER');
    const smtpPass = this.configService.get<string>('SMTP_PASS');
    const smtpPort = Number(this.configService.get<string>('SMTP_PORT') || 587);
    const smtpFrom =
      this.configService.get<string>('SMTP_FROM') ||
      'Tempora <no-reply@mkhoi207.io.vn>';

    if (smtpHost && smtpUser && smtpPass) {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      await transporter.sendMail({
        from: smtpFrom,
        to: email,
        subject: `[Tempora] Mã xác nhận đặt lại mật khẩu: ${otp}`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px;">
            <h2 style="color: #4f46e5; margin: 0 0 12px;">Tempora</h2>
            <p style="color: #334155; font-size: 14px; line-height: 1.6;">
              Xin chào <strong>${user.fullName}</strong>,<br/>
              Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản Tempora. Vui lòng nhập mã xác nhận bên dưới (có hiệu lực trong <strong>10 phút</strong>):
            </p>
            <div style="background: #eef2ff; border-radius: 12px; padding: 16px; text-align: center; margin: 20px 0;">
              <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #312e81;">${otp}</span>
            </div>
            <p style="color: #64748b; font-size: 12px;">
              Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.
            </p>
          </div>
        `,
      });

      return {
        sent: true,
        message: 'Mã xác nhận 6 số đã được gửi tới email của bạn.',
      };
    }

    // Fallback when SMTP is not configured yet (development mode)
    this.logger.warn(
      `[DEV MODE - Chưa cấu hình SMTP] Mã OTP đặt lại mật khẩu cho ${email}: ${otp} (hết hạn sau 10 phút)`,
    );

    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    return {
      sent: true,
      message: isProd
        ? 'Máy chủ chưa cấu hình SMTP để gửi email. Vui lòng liên hệ quản trị viên.'
        : 'Đang chạy chế độ local (chưa cấu hình SMTP) — mã OTP hiển thị trực tiếp để bạn test.',
      ...(!isProd ? { devOtp: otp } : {}),
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.usersService.findByEmailWithPassword(dto.email);
    if (!user || !user.resetOtpHash || !user.resetOtpExpiresAt) {
      throw new BadRequestException('Mã OTP không hợp lệ hoặc đã hết hạn');
    }

    if (user.resetOtpExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException(
        'Mã OTP đã hết hạn (quá 10 phút). Vui lòng yêu cầu mã mới.',
      );
    }

    const isValid = await bcrypt.compare(dto.otp.trim(), user.resetOtpHash);
    if (!isValid) {
      throw new BadRequestException('Mã OTP không chính xác');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.usersService.updatePassword(user._id.toString(), passwordHash);

    return {
      reset: true,
      message: 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay bây giờ.',
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.usersService.findByIdWithPassword(userId);
    if (!user) {
      throw new UnauthorizedException('Tài khoản không tồn tại');
    }

    const isMatch = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new BadRequestException('Mật khẩu hiện tại không chính xác');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.usersService.updatePassword(userId, passwordHash);

    return {
      changed: true,
      message: 'Đổi mật khẩu thành công!',
    };
  }
}
