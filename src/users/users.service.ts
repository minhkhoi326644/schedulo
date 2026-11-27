import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async create(data: {
    fullName: string;
    email: string;
    passwordHash: string;
    avatarColor?: string;
  }): Promise<UserDocument> {
    const created = new this.userModel(data);
    return created.save();
  }

  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.toLowerCase().trim() })
      .select('+passwordHash +resetOtpHash +resetOtpExpiresAt')
      .exec();
  }

  async findByIdWithPassword(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).select('+passwordHash').exec();
  }

  async setResetOtp(
    userId: string,
    otpHash: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.userModel
      .updateOne(
        { _id: userId },
        { $set: { resetOtpHash: otpHash, resetOtpExpiresAt: expiresAt } },
      )
      .exec();
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.userModel
      .updateOne(
        { _id: userId },
        {
          $set: {
            passwordHash,
            resetOtpHash: null,
            resetOtpExpiresAt: null,
          },
        },
      )
      .exec();
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase().trim() }).exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }

  async updateProfile(
    userId: string,
    updates: { fullName?: string; avatarColor?: string; avatarPreset?: string },
  ): Promise<UserDocument> {
    const updated = await this.userModel
      .findByIdAndUpdate(userId, { $set: updates }, { new: true })
      .exec();
    if (!updated) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng');
    }
    return updated;
  }
}
