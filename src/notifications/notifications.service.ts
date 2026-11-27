import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Model, Types } from 'mongoose';
import * as webpush from 'web-push';
import {
  PushSubscriptionDocument,
  PushSubscriptionEntity,
} from './schemas/push-subscription.schema';
import {
  SentReminder,
  SentReminderDocument,
} from './schemas/sent-reminder.schema';
import {
  RecurrenceType,
  ScheduleItem,
  ScheduleItemDocument,
} from '../schedules/schemas/schedule-item.schema';
import { SubscribePushDto } from './dto/subscribe-push.dto';

function formatLocalDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);
  private pushEnabled = false;
  private publicKey = '';

  constructor(
    private readonly configService: ConfigService,
    @InjectModel(PushSubscriptionEntity.name)
    private readonly subModel: Model<PushSubscriptionDocument>,
    @InjectModel(SentReminder.name)
    private readonly sentModel: Model<SentReminderDocument>,
    @InjectModel(ScheduleItem.name)
    private readonly scheduleModel: Model<ScheduleItemDocument>,
  ) {}

  onModuleInit() {
    const publicKey = this.configService.get<string>('VAPID_PUBLIC_KEY') || '';
    const privateKey =
      this.configService.get<string>('VAPID_PRIVATE_KEY') || '';
    const subject =
      this.configService.get<string>('VAPID_SUBJECT') ||
      'mailto:admin@schedulo.app';

    if (publicKey && privateKey) {
      webpush.setVapidDetails(subject, publicKey, privateKey);
      this.publicKey = publicKey;
      this.pushEnabled = true;
      this.logger.log('🔔 Web Push Notifications (VAPID) đã sẵn sàng');
    } else {
      this.logger.warn(
        '⚠️ Chưa cấu hình VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY trong .env — Web Push đang tạm tắt.',
      );
    }
  }

  getVapidPublicKey() {
    return {
      enabled: this.pushEnabled,
      publicKey: this.publicKey,
    };
  }

  async subscribe(userId: string, dto: SubscribePushDto) {
    await this.subModel.findOneAndUpdate(
      { endpoint: dto.endpoint },
      {
        $set: {
          userId: new Types.ObjectId(userId),
          endpoint: dto.endpoint,
          keys: dto.keys,
          timezoneOffsetMinutes: dto.timezoneOffsetMinutes ?? -420,
          userAgent: dto.userAgent || '',
        },
      },
      { upsert: true, new: true },
    );

    const count = await this.subModel.countDocuments({
      userId: new Types.ObjectId(userId),
    });
    return { subscribed: true, deviceCount: count };
  }

  async unsubscribe(userId: string, endpoint: string) {
    await this.subModel.deleteOne({
      userId: new Types.ObjectId(userId),
      endpoint,
    });
    const count = await this.subModel.countDocuments({
      userId: new Types.ObjectId(userId),
    });
    return { subscribed: count > 0, deviceCount: count };
  }

  async getStatus(userId: string) {
    const count = await this.subModel.countDocuments({
      userId: new Types.ObjectId(userId),
    });
    return {
      enabled: this.pushEnabled,
      subscribed: count > 0,
      deviceCount: count,
    };
  }

  async sendTestNotification(userId: string) {
    if (!this.pushEnabled) {
      throw new BadRequestException(
        'Máy chủ chưa cấu hình VAPID key cho Web Push',
      );
    }
    const subs = await this.subModel
      .find({ userId: new Types.ObjectId(userId) })
      .exec();

    if (subs.length === 0) {
      throw new BadRequestException(
        'Bạn chưa bật thông báo trên thiết bị nào. Hãy bật thông báo trước!',
      );
    }

    const delivered = await this.dispatchToSubscriptions(subs, {
      title: '🔔 Tempora — Thông báo hoạt động!',
      body: 'Bạn sẽ nhận được nhắc lịch tự động trước giờ học & làm việc ngay cả khi đóng trình duyệt.',
      tag: 'schedulo-test',
      url: '/',
    });

    return { sent: delivered, totalDevices: subs.length };
  }

  private async dispatchToSubscriptions(
    subs: PushSubscriptionDocument[],
    payload: { title: string; body: string; tag?: string; url?: string },
  ): Promise<number> {
    let delivered = 0;
    const jsonPayload = JSON.stringify(payload);

    await Promise.all(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: sub.keys,
            },
            jsonPayload,
          );
          delivered++;
        } catch (err: any) {
          if (err?.statusCode === 404 || err?.statusCode === 410) {
            // Subscription expired or revoked — remove it
            await this.subModel.deleteOne({ _id: sub._id }).exec();
            this.logger.log(`Đã dọn push subscription hết hạn: ${sub._id}`);
          } else {
            this.logger.error(
              `Gửi push thất bại (${sub._id}): ${err?.message || err}`,
            );
          }
        }
      }),
    );

    return delivered;
  }

  /**
   * Runs every minute to check upcoming schedules and send Web Push reminders.
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async checkAndSendReminders() {
    if (!this.pushEnabled) return;

    const allSubs = await this.subModel.find().exec();
    if (allSubs.length === 0) return;

    // Group subscriptions by userId
    const byUser = new Map<string, PushSubscriptionDocument[]>();
    for (const sub of allSubs) {
      const uid = sub.userId.toString();
      const list = byUser.get(uid) || [];
      list.push(sub);
      byUser.set(uid, list);
    }

    const nowUtcMs = Date.now();

    for (const [userId, subs] of byUser.entries()) {
      const tzOffset = subs[0].timezoneOffsetMinutes ?? -420;
      // Shift UTC timestamp by user's timezone offset so UTC getters reflect user's local clock
      const localDateObj = new Date(nowUtcMs - tzOffset * 60_000);
      const localDateStr = formatLocalDate(localDateObj);
      const localDayOfWeek = localDateObj.getUTCDay();
      const currentMinute =
        localDateObj.getUTCHours() * 60 + localDateObj.getUTCMinutes();

      const items = await this.scheduleModel
        .find({
          userId: new Types.ObjectId(userId),
          reminderMinutes: { $ne: null },
          $or: [
            { dayOfWeek: localDayOfWeek },
            { recurrenceType: RecurrenceType.YEARLY },
          ],
        })
        .exec();

      for (const item of items) {
        const recType: RecurrenceType =
          item.recurrenceType ??
          (item.isRecurring ? RecurrenceType.WEEKLY : RecurrenceType.NONE);

        // Verify item actually occurs on localDateStr
        if (recType === RecurrenceType.NONE) {
          if (item.date !== localDateStr) continue;
        } else if (recType === RecurrenceType.YEARLY) {
          if (!item.date || item.date.slice(5) !== localDateStr.slice(5)) {
            continue;
          }
        } else {
          if (item.dayOfWeek !== localDayOfWeek) continue;
          if (item.startDate && localDateStr < item.startDate) continue;
          if (item.endDate && localDateStr > item.endDate) continue;
        }

        const remindBefore = item.reminderMinutes ?? 15;
        let triggerMinute: number;
        if (item.isAllDay) {
          const [rh, rm] = (item.reminderTime || '08:00')
            .split(':')
            .map(Number);
          triggerMinute = (rh || 0) * 60 + (rm || 0);
        } else {
          triggerMinute = item.startMinutes - remindBefore;
        }

        if (currentMinute >= triggerMinute && currentMinute <= triggerMinute + 1) {
          try {
            await this.sentModel.create({
              scheduleId: item._id,
              occurrenceDate: localDateStr,
            });
          } catch {
            continue;
          }

          const locationPart = item.location ? ` · ${item.location}` : '';
          const body = item.isAllDay
            ? `Sự kiện cả ngày hôm nay${locationPart}`
            : `${
                remindBefore === 0
                  ? 'Bắt đầu ngay bây giờ'
                  : `Còn ${remindBefore} phút nữa`
              } (${item.startTime} – ${item.endTime}${locationPart})`;

          await this.dispatchToSubscriptions(subs, {
            title: `⏰ ${item.title}`,
            body,
            tag: `schedulo-${item._id}-${localDateStr}`,
            url: '/',
          });
        }
      }
    }
  }
}
