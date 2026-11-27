import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../auth/decorators/current-user.decorator';
import { NotificationsService } from './notifications.service';
import {
  SubscribePushDto,
  UnsubscribePushDto,
} from './dto/subscribe-push.dto';

@ApiTags('Notifications (Web Push)')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('vapid-public-key')
  @ApiOperation({ summary: 'Lấy VAPID Public Key để đăng ký Web Push' })
  getVapidKey() {
    return this.notificationsService.getVapidPublicKey();
  }

  @Get('status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Kiểm tra trạng thái đăng ký nhận thông báo' })
  status(@CurrentUser() user: CurrentUserPayload) {
    return this.notificationsService.getStatus(user.userId);
  }

  @Post('subscribe')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Lưu Push Subscription của thiết bị' })
  subscribe(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: SubscribePushDto,
  ) {
    return this.notificationsService.subscribe(user.userId, dto);
  }

  @Post('unsubscribe')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Hủy đăng ký nhận thông báo trên thiết bị' })
  unsubscribe(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: UnsubscribePushDto,
  ) {
    return this.notificationsService.unsubscribe(user.userId, dto.endpoint);
  }

  @Post('test')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Gửi thử 1 thông báo đẩy ngay lập tức' })
  sendTest(@CurrentUser() user: CurrentUserPayload) {
    return this.notificationsService.sendTestNotification(user.userId);
  }
}
