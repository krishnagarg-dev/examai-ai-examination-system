
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Attempt,
  AttemptStatus,
  AnswerReviewStatus,
} from '../attempts/schemas/attempt.schema';
import { Exam } from '../exams/schemas/exam.schema';

@Injectable()
export class ResultsService {
  constructor(
    @InjectModel(Attempt.name)
    private readonly attemptModel: Model<Attempt>,
    @InjectModel(Exam.name)
    private readonly examModel: Model<Exam>,
  ) {}

  async getTeacherResults(teacherId: string) {
    const exams = await this.examModel
      .find({ createdBy: new Types.ObjectId(teacherId) })
      .select('_id title code subject totalMarks resultsPublished')
      .lean();

    const examIds = exams.map((exam) => exam._id);

    const attempts = await this.attemptModel
      .find({
        examId: { $in: examIds },
        status: AttemptStatus.SUBMITTED,
      })
      .populate('studentId', 'name email rollNo')
      .populate('examId', 'title code subject totalMarks resultsPublished')
      .sort({ submittedAt: -1 })
      .lean();

    return attempts;
  }

  async reviewAttempt(
    teacherId: string,
    attemptId: string,
    answers: { questionId: string; marksAwarded: number }[],
  ) {
    if (!Types.ObjectId.isValid(attemptId)) {
      throw new BadRequestException('Invalid attempt ID');
    }

    const attempt = await this.attemptModel.findById(attemptId);

    if (!attempt) {
      throw new NotFoundException('Attempt not found');
    }

    const exam = await this.examModel.findById(attempt.examId);

    if (!exam) {
      throw new NotFoundException('Exam not found');
    }

    if (String(exam.createdBy) !== teacherId) {
      throw new ForbiddenException('You cannot review this attempt');
    }

    if (exam.resultsPublished) {
      throw new BadRequestException('Published results cannot be edited');
    }

    if (!Array.isArray(answers)) {
      throw new BadRequestException('Invalid answers');
    }

    for (const item of answers) {
      if (
        !Types.ObjectId.isValid(item.questionId) ||
        !Number.isFinite(item.marksAwarded) ||
        item.marksAwarded < 0
      ) {
        throw new BadRequestException('Invalid review marks');
      }

      const answer = attempt.answers.find(
        (entry) => String(entry.questionId) === item.questionId,
      );

      if (!answer) {
        throw new BadRequestException('Answer not found');
      }

      const examQuestion = exam.questions.find(
        (entry) => String(entry.questionId) === item.questionId,
      );

      if (!examQuestion || item.marksAwarded > examQuestion.marks) {
        throw new BadRequestException('Marks exceed question limit');
      }

      answer.marksAwarded = item.marksAwarded;
      answer.isReviewed = true;
    }

    const allReviewed = attempt.answers.every((answer) => answer.isReviewed);
    const totalScore = attempt.answers.reduce(
      (sum, answer) => sum + answer.marksAwarded,
      0,
    );

    attempt.score = totalScore;
    attempt.finalScore = allReviewed ? totalScore : null;
    attempt.reviewStatus = allReviewed
      ? AnswerReviewStatus.REVIEWED
      : AnswerReviewStatus.PENDING;

    await attempt.save();

    return {
      message: 'Attempt reviewed successfully',
      score: attempt.score,
      finalScore: attempt.finalScore,
      reviewStatus: attempt.reviewStatus,
    };
  }

  async publishResults(teacherId: string, examId: string) {
    if (!Types.ObjectId.isValid(examId)) {
      throw new BadRequestException('Invalid exam ID');
    }

    const exam = await this.examModel.findById(examId);

    if (!exam) {
      throw new NotFoundException('Exam not found');
    }

    if (String(exam.createdBy) !== teacherId) {
      throw new ForbiddenException('You cannot publish these results');
    }

    const pending = await this.attemptModel.countDocuments({
      examId: exam._id,
      status: AttemptStatus.SUBMITTED,
      reviewStatus: AnswerReviewStatus.PENDING,
    });

    if (pending > 0) {
      throw new BadRequestException(
        'Review all submitted attempts before publishing results',
      );
    }

    exam.resultsPublished = true;
    exam.resultsPublishedAt = new Date();
    await exam.save();

    return { message: 'Results published successfully' };
  }

  async getStudentResults(studentId: string) {
    const attempts = await this.attemptModel
      .find({
        studentId: new Types.ObjectId(studentId),
        status: AttemptStatus.SUBMITTED,
      })
      .populate({
        path: 'examId',
        match: { resultsPublished: true },
        select: 'title code subject totalMarks resultsPublished',
      })
      .sort({ submittedAt: -1 })
      .lean();

    return attempts.filter((attempt) => attempt.examId);
  }
}
