import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Role } from '../../common/enums/role.enum';

export type UserDocument = HydratedDocument<User>;

@Schema({
  timestamps: true,
  collection: 'users',
  toJSON: {
    virtuals: true,
    transform: (_doc, ret: any) => {
      ret.id = ret._id?.toString();
      delete ret._id;
      delete ret.__v;
      delete ret.passwordHash;
      delete ret.resetOtpHash;
      delete ret.resetOtpExpiresAt;
      return ret;
    },
  },
})
export class User {
  @Prop({ required: true, trim: true, maxlength: 100 })
  fullName: string;

  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
  })
  email: string;

  @Prop({ required: true, select: false })
  passwordHash: string;

  @Prop({ type: String, enum: Role, default: Role.USER })
  role: Role;

  @Prop({ default: '#4f46e5' })
  avatarColor: string;

  @Prop({ default: 'initials' })
  avatarPreset: string;

  @Prop({ type: String, default: null, select: false })
  resetOtpHash?: string | null;

  @Prop({ type: Date, default: null, select: false })
  resetOtpExpiresAt?: Date | null;
}

export const UserSchema = SchemaFactory.createForClass(User);
