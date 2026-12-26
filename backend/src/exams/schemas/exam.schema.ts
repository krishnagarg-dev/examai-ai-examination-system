
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ExamDocument = HydratedDocument<Exam>;

export enum ExamStatus {
  DRAFT = 'draft',
  SCHEDULED = 'scheduled',
  LIVE = 'live',
  COMPLETED = 'completed',
}

@Schema({ _id: false })
export class ExamQuestion {
  @Prop({
    type: Types.ObjectId,
    ref: 'Question',
    required: true,
  })
  questionId!: Types.ObjectId;

  @Prop({
    required: true,
    min: 1,
  })
  marks!: number;

  @Prop({
    required: true,
    min: 0,
  })
  order!: number;
}

export const ExamQuestionSchema =
  SchemaFactory.createForClass(ExamQuestion);

@Schema({ timestamps: true })
export class Exam {
  @Prop({ required: true, trim: true })
  title!: string;

  @Prop({
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
  })
  code!: string;

  @Prop({ required: true, trim: true })
  subject!: string;

  @Prop({ trim: true })
  description?: string;

  @Prop({ trim: true })
  department?: string;

  @Prop({ trim: true })
  semester?: string;

  @Prop({ required: true, min: 1 })
  duration!: number;

  @Prop({ required: true, min: 1 })
  totalMarks!: number;

  @Prop({ required: true, min: 1, default: 1 })
  totalQuestions!: number;

  @Prop({
    type: [ExamQuestionSchema],
    default: [],
  })
  questions!: ExamQuestion[];

  @Prop({ required: true })
  startTime!: Date;

  @Prop({ required: true })
  endTime!: Date;

  @Prop({
    type: String,
    enum: Object.values(ExamStatus),
    default: ExamStatus.DRAFT,
  })
  status!: ExamStatus;

  @Prop({ type: Boolean, default: true })
  proctoringEnabled!: boolean;

  @Prop({ type: Boolean, default: true })
  cameraMonitoring!: boolean;

  @Prop({ type: Boolean, default: true })
  tabSwitchDetection!: boolean;

  @Prop({ type: Boolean, default: false })
  negativeMarkingEnabled!: boolean;

  @Prop({ type: Number, min: 0, default: 0 })
  negativeMarks!: number;

  @Prop({ type: Boolean, default: false })
  resultsPublished!: boolean;

  @Prop({ type: Date, default: null })
  resultsPublishedAt?: Date | null;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  createdBy!: Types.ObjectId;
}

export const ExamSchema = SchemaFactory.createForClass(Exam);

ExamSchema.index({ createdBy: 1, createdAt: -1 });
