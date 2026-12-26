
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type AttemptDocument = HydratedDocument<Attempt>;

export enum AttemptStatus {
  IN_PROGRESS = 'in_progress',
  SUBMITTED = 'submitted',
  TERMINATED = 'terminated',
  EXPIRED = 'expired',
}

export enum AnswerReviewStatus {
  PENDING = 'pending',
  REVIEWED = 'reviewed',
}

@Schema({ _id: false })
export class AttemptAnswer {
  @Prop({
    type: Types.ObjectId,
    ref: 'Question',
    required: true,
  })
  questionId!: Types.ObjectId;

  @Prop({ type: String, default: '' })
  answer!: string;

  @Prop({ type: Number, min: 0, default: 0 })
  marksAwarded!: number;

  @Prop({ type: Boolean, default: false })
  isReviewed!: boolean;
}

export const AttemptAnswerSchema =
  SchemaFactory.createForClass(AttemptAnswer);

@Schema({ timestamps: true })
export class Attempt {
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  studentId!: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Exam',
    required: true,
  })
  examId!: Types.ObjectId;

  @Prop({
    type: String,
    enum: Object.values(AttemptStatus),
    default: AttemptStatus.IN_PROGRESS,
  })
  status!: AttemptStatus;

  @Prop({
    type: Date,
    default: null,
  })
  startedAt!: Date | null;

  @Prop({
    type: Date,
    default: null,
  })
  submittedAt!: Date | null;

  @Prop({
    type: Date,
    default: null,
  })
  terminatedAt!: Date | null;

  @Prop({
    type: String,
    default: null,
  })
  terminationReason!: string | null;

  @Prop({
    type: Number,
    default: 0,
  })
  violationCount!: number;

  // Automatically calculated MCQ score.
  @Prop({
    type: Number,
    default: 0,
    min: 0,
  })
  score!: number;

  // Student's submitted answers.
  @Prop({
    type: [AttemptAnswerSchema],
    default: [],
  })
  answers!: AttemptAnswer[];

  // Final score after teacher review.
  @Prop({
    type: Number,
    default: null,
    min: 0,
  })
  finalScore!: number | null;

  @Prop({
    type: String,
    enum: Object.values(AnswerReviewStatus),
    default: AnswerReviewStatus.PENDING,
  })
  reviewStatus!: AnswerReviewStatus;
}

export const AttemptSchema = SchemaFactory.createForClass(Attempt);
