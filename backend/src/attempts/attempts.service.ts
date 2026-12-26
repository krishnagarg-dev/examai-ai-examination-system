
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import {
  Attempt,
  AttemptDocument,
  AttemptStatus,
  AnswerReviewStatus,
} from './schemas/attempt.schema';

import { FaceIdentityService } from '../face-identity/face-identity.service';
import { ExamsService } from '../exams/exams.service';

interface SubmittedAnswer {
  questionId: string;
  answer: string;
}

@Injectable()
export class AttemptsService {
  constructor(
    @InjectModel(Attempt.name)
    private readonly attemptModel: Model<AttemptDocument>,

    private readonly faceIdentityService: FaceIdentityService,

    private readonly examsService: ExamsService,
  ) {}

  async start(studentId: string, examId: string) {
    if (
      !Types.ObjectId.isValid(studentId) ||
      !Types.ObjectId.isValid(examId)
    ) {
      throw new BadRequestException('Invalid student or exam ID');
    }

    const exam = await this.examsService.findOne(examId);
    const examStatus = String(exam.status || '').toLowerCase();

    if (
      examStatus === 'draft' ||
      examStatus === 'completed' ||
      examStatus === 'expired'
    ) {
      throw new ForbiddenException('This examination is not available');
    }

    const startTime = new Date(exam.startTime).getTime();
    const endTime = new Date(exam.endTime).getTime();
    const now = Date.now();

    if (
      !Number.isFinite(startTime) ||
      !Number.isFinite(endTime) ||
      endTime <= startTime
    ) {
      throw new ForbiddenException('This examination has an invalid schedule');
    }

    if (now < startTime) {
      throw new ForbiddenException('This examination has not started yet');
    }

    if (now >= endTime) {
      throw new ForbiddenException('The examination window has closed');
    }

    const existingAttempt = await this.attemptModel.findOne({
      studentId: new Types.ObjectId(studentId),
      examId: new Types.ObjectId(examId),
      status: AttemptStatus.IN_PROGRESS,
    });

    if (existingAttempt) {
      return existingAttempt;
    }

    await this.faceIdentityService.consumeVerification(
      studentId,
      examId,
    );

    return this.attemptModel.create({
      studentId: new Types.ObjectId(studentId),
      examId: new Types.ObjectId(examId),
      status: AttemptStatus.IN_PROGRESS,
      startedAt: new Date(),
    });
  }

  async findById(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid attempt ID');
    }

    const attempt = await this.attemptModel.findById(id);

    if (!attempt) {
      throw new NotFoundException('Attempt not found');
    }

    return attempt;
  }

  async terminate(id: string, reason: string) {
    const attempt = await this.findById(id);

    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      return attempt;
    }

    attempt.status = AttemptStatus.TERMINATED;
    attempt.terminatedAt = new Date();
    attempt.terminationReason = reason || 'Proctoring violation';

    return attempt.save();
  }

  async submit(id: string, submittedAnswers: SubmittedAnswer[] = []) {
    const attempt = await this.findById(id);

    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      return attempt;
    }

    if (!Array.isArray(submittedAnswers)) {
      throw new BadRequestException('Invalid submitted answers');
    }

    const exam = await this.examsService.findOne(
      String(attempt.examId),
    );

    const examQuestions = exam.questions || [];

    const answerMap = new Map<string, string>();

    for (const item of submittedAnswers) {
      if (
        !item ||
        !Types.ObjectId.isValid(item.questionId) ||
        typeof item.answer !== 'string'
      ) {
        throw new BadRequestException('Invalid answer format');
      }

      const questionId = String(item.questionId);

      if (answerMap.has(questionId)) {
        throw new BadRequestException('Duplicate question answer');
      }

      answerMap.set(questionId, item.answer);
    }

    let calculatedScore = 0;

    const savedAnswers = examQuestions.map((examQuestion: any) => {
      const question = examQuestion.questionId;

      if (!question || !question._id) {
        throw new BadRequestException(
          'Exam contains an unavailable question',
        );
      }

      const questionId = String(question._id);
      const answer = answerMap.get(questionId) || '';

      let marksAwarded = 0;

      if (String(question.type).toLowerCase() === 'mcq') {
        const correctAnswer = String(question.correctAnswer ?? '');
        const isCorrect =
          answer.trim() !== '' && answer === correctAnswer;

        if (isCorrect) {
          marksAwarded = Number(examQuestion.marks) || 0;
        } else if (
          answer.trim() !== '' &&
          exam.negativeMarkingEnabled
        ) {
          marksAwarded = -(
            Number(exam.negativeMarks) || 0
          );
        }

        calculatedScore += marksAwarded;

        return {
          questionId: question._id,
          answer,
          marksAwarded,
          isReviewed: true,
        };
      }

      // Descriptive answers are saved for teacher evaluation.
      return {
        questionId: question._id,
        answer,
        marksAwarded: 0,
        isReviewed: false,
      };
    });

    // Reject answers that do not belong to this examination.
    const validQuestionIds = new Set(
      examQuestions.map((item: any) =>
        String(item.questionId?._id || item.questionId),
      ),
    );

    for (const questionId of answerMap.keys()) {
      if (!validQuestionIds.has(questionId)) {
        throw new BadRequestException(
          'Submitted answer contains an invalid question',
        );
      }
    }

    attempt.answers = savedAnswers as any;
    attempt.score = Math.max(0, calculatedScore);
    attempt.finalScore = null;
    attempt.reviewStatus = AnswerReviewStatus.PENDING;
    attempt.status = AttemptStatus.SUBMITTED;
    attempt.submittedAt = new Date();

    return attempt.save();
  }

  async incrementViolation(id: string) {
    const attempt = await this.findById(id);

    attempt.violationCount += 1;

    return attempt.save();
  }
}
