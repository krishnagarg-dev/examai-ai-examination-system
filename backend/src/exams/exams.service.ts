
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Exam, ExamDocument } from './schemas/exam.schema';
import {
  Question,
  QuestionDocument,
} from '../questions/schemas/question.schema';

type ExamQuestionInput = {
  questionId: string;
  marks: number;
  order: number;
};

type CreateExamDto = {
  title: string;
  code: string;
  subject: string;
  description?: string;
  department?: string;
  semester?: string;
  duration: number;
  totalMarks: number;
  totalQuestions: number;
  startTime: string | Date;
  endTime: string | Date;
  status?: 'draft' | 'scheduled';
  questions?: ExamQuestionInput[];
  proctoringEnabled?: boolean;
  cameraMonitoring?: boolean;
  tabSwitchDetection?: boolean;
  negativeMarkingEnabled?: boolean;
  negativeMarks?: number;
};

@Injectable()
export class ExamsService {
  constructor(
    @InjectModel(Exam.name)
    private readonly examModel: Model<ExamDocument>,
    @InjectModel(Question.name)
    private readonly questionModel: Model<QuestionDocument>,
  ) {}

  private async validateQuestions(
    questions: ExamQuestionInput[],
    totalMarks: number,
    user: { id: string; role: string },
  ) {
    if (!questions.length) {
      throw new BadRequestException('Select at least one question');
    }

    const ids = questions.map((q) => q.questionId);

    if (
      ids.some((id) => !Types.ObjectId.isValid(id)) ||
      new Set(ids).size !== ids.length
    ) {
      throw new BadRequestException(
        'Invalid or duplicate question selection',
      );
    }

    if (
      questions.some(
        (q) =>
          !Number.isInteger(q.marks) ||
          q.marks < 1 ||
          !Number.isInteger(q.order) ||
          q.order < 0,
      )
    ) {
      throw new BadRequestException(
        'Invalid question marks or order',
      );
    }

    const orders = questions.map((q) => q.order);

    if (new Set(orders).size !== orders.length) {
      throw new BadRequestException(
        'Question order values must be unique',
      );
    }

    const calculatedMarks = questions.reduce(
      (sum, q) => sum + q.marks,
      0,
    );

    if (calculatedMarks !== totalMarks) {
      throw new BadRequestException(
        'Total marks must equal the sum of selected question marks',
      );
    }

    // Verify that selected question IDs exist.
    // Ownership and active-status restrictions removed.
    const validQuestions = await this.questionModel
      .find({
        _id: { $in: ids },
      })
      .select('_id')
      .lean();

    if (validQuestions.length !== ids.length) {
      throw new BadRequestException(
        'One or more selected questions do not exist',
      );
    }
  }

  private async validateExamData(dto: CreateExamDto) {
    if (
      !dto.code?.trim() ||
      !dto.title?.trim() ||
      !dto.subject?.trim()
    ) {
      throw new BadRequestException(
        'Exam title, code and subject are required',
      );
    }

    if (!Number.isInteger(dto.duration) || dto.duration < 1) {
      throw new BadRequestException(
        'Duration must be at least one minute',
      );
    }

    if (!Number.isInteger(dto.totalMarks) || dto.totalMarks < 1) {
      throw new BadRequestException(
        'Total marks must be at least 1',
      );
    }

    if (
      !Number.isInteger(dto.totalQuestions) ||
      dto.totalQuestions < 1
    ) {
      throw new BadRequestException(
        'Total questions must be at least 1',
      );
    }

    if (
      dto.negativeMarkingEnabled &&
      (!Number.isFinite(dto.negativeMarks) ||
        (dto.negativeMarks ?? 0) < 0)
    ) {
      throw new BadRequestException(
        'Negative marks must be a valid non-negative number',
      );
    }

    const startTime = new Date(dto.startTime);
    const endTime = new Date(dto.endTime);

    if (
      Number.isNaN(startTime.getTime()) ||
      Number.isNaN(endTime.getTime()) ||
      endTime <= startTime
    ) {
      throw new BadRequestException(
        'Invalid examination date or time range',
      );
    }

    return { startTime, endTime };
  }

  private async validateQuestionSelection(
    status: 'draft' | 'scheduled',
    questions: ExamQuestionInput[],
    totalQuestions: number,
    totalMarks: number,
    startTime: Date,
    user: { id: string; role: string },
  ) {
    if (status === 'scheduled' && startTime <= new Date()) {
      throw new BadRequestException(
        'Exam must be scheduled for a future time',
      );
    }

    if (
      status === 'scheduled' &&
      questions.length !== totalQuestions
    ) {
      throw new BadRequestException(
        'Selected question count does not match total questions',
      );
    }

    if (questions.length > 0) {
      await this.validateQuestions(questions, totalMarks, user);
    }

    if (status === 'scheduled' && questions.length === 0) {
      throw new BadRequestException(
        'Select at least one question',
      );
    }
  }

  async create(
    dto: CreateExamDto,
    user: { id: string; role: string },
  ) {
    const { startTime, endTime } =
      await this.validateExamData(dto);

    const normalizedCode = dto.code.trim().toUpperCase();

    if (await this.examModel.exists({ code: normalizedCode })) {
      throw new BadRequestException(
        'An exam with this code already exists',
      );
    }

    const status = dto.status || 'draft';

    if (!['draft', 'scheduled'].includes(status)) {
      throw new BadRequestException('Invalid exam status');
    }

    const questions = dto.questions || [];

    await this.validateQuestionSelection(
      status,
      questions,
      dto.totalQuestions,
      dto.totalMarks,
      startTime,
      user,
    );

    const exam = new this.examModel({
      ...dto,
      code: normalizedCode,
      title: dto.title.trim(),
      subject: dto.subject.trim(),
      startTime,
      endTime,
      status,
      questions: questions.map((q) => ({
        questionId: new Types.ObjectId(q.questionId),
        marks: q.marks,
        order: q.order,
      })),
      totalQuestions: Math.max(1, questions.length),
      createdBy: user.id,
      resultsPublished: false,
      resultsPublishedAt: null,
    });

    try {
      return await exam.save();
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new BadRequestException(
          'An exam with this code already exists',
        );
      }

      throw error;
    }
  }

  async findAll(user: { id: string; role: string }) {
    const filter: Record<string, unknown> =
      user.role === 'admin'
        ? {}
        : user.role === 'student'
          ? {
              status: {
                $in: ['scheduled', 'live', 'completed'],
              },
            }
          : { createdBy: user.id };

    return this.examModel
      .find(filter)
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(
    id: string,
    user?: { id: string; role: string },
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid exam ID');
    }

    const exam = await this.examModel
      .findById(id)
      .populate('createdBy', 'name email role')
      .populate({
        path: 'questions.questionId',
        select:
          user?.role === 'student'
            ? '-correctAnswer -explanation'
            : undefined,
      })
      .exec();

    if (!exam) {
      throw new NotFoundException('Exam not found');
    }

    const ownerId = (exam.createdBy as any)?._id
      ? String((exam.createdBy as any)._id)
      : String(exam.createdBy);

    if (
      user?.role === 'teacher' &&
      ownerId !== user.id
    ) {
      throw new NotFoundException('Exam not found');
    }

    if (
      user?.role === 'student' &&
      exam.status === 'draft'
    ) {
      throw new NotFoundException('Exam not found');
    }

    return exam;
  }

  async update(
    id: string,
    dto: CreateExamDto,
    user: { id: string; role: string },
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid exam ID');
    }

    const filter: Record<string, unknown> = { _id: id };

    if (user.role !== 'admin') {
      filter.createdBy = user.id;
    }

    const exam = await this.examModel.findOne(filter);

    if (!exam) {
      throw new NotFoundException('Exam not found');
    }

    if (exam.status !== 'draft') {
      throw new BadRequestException(
        'Only draft examinations can be edited',
      );
    }

    const { startTime, endTime } =
      await this.validateExamData(dto);

    const normalizedCode = dto.code.trim().toUpperCase();

    const duplicate = await this.examModel.findOne({
      code: normalizedCode,
      _id: { $ne: id },
    });

    if (duplicate) {
      throw new BadRequestException(
        'An exam with this code already exists',
      );
    }

    const status = dto.status || 'draft';

    if (!['draft', 'scheduled'].includes(status)) {
      throw new BadRequestException('Invalid exam status');
    }

    const questions = dto.questions || [];

    await this.validateQuestionSelection(
      status,
      questions,
      dto.totalQuestions,
      dto.totalMarks,
      startTime,
      user,
    );

    Object.assign(exam, {
      ...dto,
      title: dto.title.trim(),
      code: normalizedCode,
      subject: dto.subject.trim(),
      startTime,
      endTime,
      status,
      questions: questions.map((q) => ({
        questionId: new Types.ObjectId(q.questionId),
        marks: q.marks,
        order: q.order,
      })),
      totalQuestions: Math.max(1, questions.length),
    });

    return exam.save();
  }

  async remove(
    id: string,
    user: { id: string; role: string },
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid exam ID');
    }

    const filter: Record<string, unknown> = { _id: id };

    if (user.role !== 'admin') {
      filter.createdBy = user.id;
    }

    const exam = await this.examModel.findOne(filter);

    if (!exam) {
      throw new NotFoundException('Exam not found');
    }

    if (exam.status !== 'draft') {
      throw new BadRequestException(
        'Only draft examinations can be deleted',
      );
    }

    await exam.deleteOne();

    return {
      message: 'Draft examination deleted successfully',
    };
  }
}
