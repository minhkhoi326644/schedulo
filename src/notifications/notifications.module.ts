import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  PushSubscriptionEntity,
  PushSubscriptionSchema,
} from './schemas/push-subscription.schema';
import {
  SentReminder,
  SentReminderSchema,
} from './schemas/sent-reminder.schema';
import {
  ScheduleItem,
  ScheduleItemSchema,
} from '../schedules/schemas/schedule-item.schema';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PushSubscriptionEntity.name, schema: PushSubscriptionSchema },
      { name: SentReminder.name, schema: SentReminderSchema },
      { name: ScheduleItem.name, schema: ScheduleItemSchema },
    ]),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
