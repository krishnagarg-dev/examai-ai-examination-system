import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { User, UserDocument, UserRole } from '../users/schemas/user.schema';
import { Exam, ExamDocument } from '../exams/schemas/exam.schema';
import {
  Attempt,
  AttemptDocument,
  AttemptStatus,
} from '../attempts/schemas/attempt.schema';
import {
  Proctoring,
  ProctoringDocument,
} from '../proctoring/schemas/proctoring.schema';

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,

    @InjectModel(Exam.name)
    private readonly examModel: Model<ExamDocument>,

    @InjectModel(Attempt.name)
    private readonly attemptModel: Model<AttemptDocument>,

    @InjectModel(Proctoring.name)
    private readonly proctoringModel: Model<ProctoringDocument>,
  ) {}

  async getOverview() {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 6);
    weekStart.setHours(0, 0, 0, 0);

    const [
      totalStudents,
      totalExams,
      activeAttempts,
      completedAttempts,
      totalViolations,
      recentExams,
      securityAlerts,
      weeklyActivity,
    ] = await Promise.all([
      this.userModel.countDocuments({ role: UserRole.STUDENT }),

      this.examModel.countDocuments(),

      this.attemptModel.countDocuments({
        status: AttemptStatus.IN_PROGRESS,
      }),

      this.attemptModel.countDocuments({
        status: AttemptStatus.SUBMITTED,
      }),

      this.proctoringModel.countDocuments(),

      this.examModel
        .find()
        .select('title code subject status startTime endTime createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean()
        .exec(),

      this.proctoringModel
        .find()
        .populate('studentId', 'name email rollNo')
        .populate('examId', 'title code')
        .select('studentId examId violationType description severity occurredAt')
        .sort({ occurredAt: -1 })
        .limit(10)
        .lean()
        .exec(),

      this.attemptModel.aggregate([
        {
          $match: {
            createdAt: { $gte: weekStart, $lte: now },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt',
              },
            },
            attempts: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const activityMap = new Map(
      weeklyActivity.map((item: { _id: string; attempts: number }) => [
        item._id,
        item.attempts,
      ]),
    );

    const weeklyData = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + index);

      const key = date.toISOString().slice(0, 10);

      return {
        date: key,
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        attempts: activityMap.get(key) || 0,
      };
    });

    return {
      stats: {
        totalStudents,
        totalExams,
        activeAttempts,
        completedAttempts,
        totalViolations,
      },
      recentExams,
      securityAlerts,
      weeklyActivity: weeklyData,
    };
  }
}