
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type FaceVerificationDocument =
  HydratedDocument<FaceVerification>;

@Schema({ timestamps: true })
export class FaceVerification {
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  studentId!: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Exam',
    required: true,
    index: true,
  })
  examId!: Types.ObjectId;

  @Prop({ required: true, default: true })
  verified!: boolean;

  @Prop({ required: true })
  similarity!: number;

  @Prop({ required: true })
  modelVersion!: string;

  @Prop({ required: true })
  expiresAt!: Date;

  @Prop({ type: Date, default: null })
  consumedAt!: Date | null;
}

export const FaceVerificationSchema =
  SchemaFactory.createForClass(FaceVerification);

FaceVerificationSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 },
);
