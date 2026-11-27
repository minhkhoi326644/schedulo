import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PushSubscriptionDocument = HydratedDocument<PushSubscriptionEntity>;

@Schema({
  timestamps: true,
  collection: 'push_subscriptions',
})
export class PushSubscriptionEntity {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, unique: true })
  endpoint: string;

  @Prop({
    type: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
    required: true,
    _id: false,
  })
  keys: {
    p256dh: string;
    auth: string;
  };

  /** JS Date.prototype.getTimezoneOffset() (VD: Việt Nam UTC+7 là -420) */
  @Prop({ default: -420 })
  timezoneOffsetMinutes: number;

  @Prop({ default: '' })
  userAgent: string;
}

export const PushSubscriptionSchema = SchemaFactory.createForClass(
  PushSubscriptionEntity,
);
