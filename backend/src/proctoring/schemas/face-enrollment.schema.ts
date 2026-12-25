
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type FaceEnrollmentDocument =
  HydratedDocument<FaceEnrollment>;

@Schema({ timestamps: true })
export class FaceEnrollment {
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  })
  studentId!: Types.ObjectId;

  @Prop({ required: true, select: false })
  encryptedEmbedding!: string;

  @Prop({ required: true, select: false })
  iv!: string;

  @Prop({ required: true, select: false })
  authTag!: string;

  @Prop({ required: true })
  modelVersion!: string;

  @Prop({ type: Date, default: Date.now })
  enrolledAt!: Date;
}

export const FaceEnrollmentSchema =
  SchemaFactory.createForClass(FaceEnrollment);
