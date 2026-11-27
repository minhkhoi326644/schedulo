import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type SentReminderDocument = HydratedDocument<SentReminder>;

@Schema({
  timestamps: true,
  collection: 'sent_reminders',
})
export class SentReminder {
  @Prop({ type: Types.ObjectId, ref: 'ScheduleItem', required: true })
  scheduleId: Types.ObjectId;

  /** YYYY-MM-DD in user's local timezone */
  @Prop({ required: true })
  occurrenceDate: string;

  /** Auto-expire after 7 days */
  @Prop({ default: () => new Date(), expires: 60 * 60 * 24 * 7 })
  sentAt: Date;
}

export const SentReminderSchema = SchemaFactory.createForClass(SentReminder);
SentReminderSchema.index({ scheduleId: 1, occurrenceDate: 1 }, { unique: true });
