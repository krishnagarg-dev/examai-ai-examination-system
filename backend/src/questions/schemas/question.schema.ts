
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type QuestionDocument = HydratedDocument<Question>;

export enum QuestionType {
  MCQ = 'MCQ',
  DESCRIPTIVE = 'Descriptive',
}

export enum QuestionDifficulty {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard',
}

@Schema({ _id: false })
export class QuestionOption {
  @Prop({ type: String, required: true, trim: true })
  text!: string;

  @Prop({ type: String, required: true, trim: true })
  value!: string;
}

export const QuestionOptionSchema =
  SchemaFactory.createForClass(QuestionOption);

@Schema({ timestamps: true })
export class Question {
  @Prop({ type: String, required: true, trim: true })
  question!: string;

  @Prop({ type: String, required: true, trim: true })
  subject!: string;

  @Prop({
    type: String,
    enum: Object.values(QuestionType),
    required: true,
  })
  type!: QuestionType;

  @Prop({ type: [QuestionOptionSchema], default: [] })
  options!: QuestionOption[];

  @Prop({ type: String, default: null })
  correctAnswer?: string;

  @Prop({ type: String, default: '' })
  explanation?: string;

  @Prop({ type: Number, required: true, min: 1 })
  marks!: number;

  @Prop({
    type: String,
    enum: Object.values(QuestionDifficulty),
    default: QuestionDifficulty.MEDIUM,
  })
  difficulty!: QuestionDifficulty;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy!: Types.ObjectId;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;
}

export const QuestionSchema = SchemaFactory.createForClass(Question);
