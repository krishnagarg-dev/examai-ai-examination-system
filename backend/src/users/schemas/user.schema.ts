import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export enum UserRole {
  ADMIN = 'admin',
  STUDENT = 'student',
  TEACHER = 'teacher',
}

export enum UserAccountStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

@Schema({ _id: false })
export class UserPreferences {
  @Prop({ type: Boolean, default: true })
  emailNotifications: boolean;

  @Prop({ type: Boolean, default: true })
  examReminders: boolean;

  @Prop({ type: Boolean, default: false })
  soundAlerts: boolean;
}

export const UserPreferencesSchema =
  SchemaFactory.createForClass(UserPreferences);

export type UserDocument = HydratedDocument<User>;

@Schema({
  timestamps: true,
})
export class User {
  @Prop({
    required: true,
    trim: true,
  })
  name: string;

  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  })
  email: string;

  @Prop({
    required: true,
    minlength: 6,
  })
  password: string;

  @Prop({
    type: String,
    enum: UserRole,
    default: UserRole.STUDENT,
  })
  role: UserRole;

  @Prop({
    type: String,
    trim: true,
    unique: true,
    sparse: true,
  })
  rollNo?: string;

  @Prop({
    type: String,
    trim: true,
  })
  course?: string;

  @Prop({
    type: String,
    enum: UserAccountStatus,
    default: UserAccountStatus.ACTIVE,
  })
  status: UserAccountStatus;

  @Prop({
    type: UserPreferencesSchema,
    default: () => ({}),
  })
  preferences: UserPreferences;

  // Automatically maintained by Mongoose because timestamps: true is enabled.
  createdAt?: Date;
  updatedAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
