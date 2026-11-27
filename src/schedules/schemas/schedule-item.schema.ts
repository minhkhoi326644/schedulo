import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ScheduleItemDocument = HydratedDocument<ScheduleItem>;

export enum ScheduleCategory {
  STUDY = 'STUDY',
  WORK = 'WORK',
  EXAM = 'EXAM',
  PERSONAL = 'PERSONAL',
  OTHER = 'OTHER',
}

export enum RecurrenceType {
  NONE = 'NONE',
  WEEKLY = 'WEEKLY',
  YEARLY = 'YEARLY',
}

@Schema({
  timestamps: true,
  collection: 'schedule_items',
  toJSON: {
    virtuals: true,
    transform: (_doc, ret: any) => {
      ret.id = ret._id?.toString();
      ret.userId = ret.userId?.toString();
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
})
export class ScheduleItem {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 150 })
  title: string;

  @Prop({
    type: String,
    enum: ScheduleCategory,
    default: ScheduleCategory.STUDY,
  })
  category: ScheduleCategory;

  @Prop({ default: '#4f46e5' })
  color: string;

  @Prop({ trim: true, maxlength: 150, default: '' })
  location: string;

  @Prop({ trim: true, maxlength: 100, default: '' })
  instructor: string;

  @Prop({ trim: true, maxlength: 1000, default: '' })
  notes: string;

  @Prop({ default: true })
  isRecurring: boolean;

  @Prop({
    type: String,
    enum: RecurrenceType,
    default: function (this: any) {
      return this?.isRecurring === false
        ? RecurrenceType.NONE
        : RecurrenceType.WEEKLY;
    },
  })
  recurrenceType: RecurrenceType;

  @Prop({ default: false })
  isAllDay: boolean;

  /** 0 = Chủ nhật, 1 = Thứ 2, ..., 6 = Thứ 7 */
  @Prop({ required: true, min: 0, max: 6, index: true })
  dayOfWeek: number;

  /** YYYY-MM-DD (bắt buộc khi isRecurring = false) */
  @Prop({ default: null, index: true })
  date?: string | null;

  /** YYYY-MM-DD (tuỳ chọn cho lịch lặp theo học kỳ) */
  @Prop({ default: null })
  startDate?: string | null;

  /** YYYY-MM-DD (tuỳ chọn cho lịch lặp theo học kỳ) */
  @Prop({ default: null })
  endDate?: string | null;

  /** HH:mm */
  @Prop({ required: true })
  startTime: string;

  /** HH:mm */
  @Prop({ required: true })
  endTime: string;

  @Prop({ required: true, index: true })
  startMinutes: number;

  @Prop({ required: true, index: true })
  endMinutes: number;

  /** Số phút nhắc trước khi bắt đầu (null = không nhắc) */
  @Prop({ type: Number, default: 15, min: 0, max: 1440 })
  reminderMinutes?: number | null;

  /** Giờ nhắc cụ thể HH:mm cho sự kiện cả ngày (VD: "08:00", "00:00") */
  @Prop({ type: String, default: '08:00' })
  reminderTime?: string | null;
}

export const ScheduleItemSchema = SchemaFactory.createForClass(ScheduleItem);
ScheduleItemSchema.index({ userId: 1, dayOfWeek: 1, startMinutes: 1 });
ScheduleItemSchema.index({ userId: 1, date: 1, startMinutes: 1 });
