import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

import { User, UserSchema } from '../users/schemas/user.schema';
import { Exam, ExamSchema } from '../exams/schemas/exam.schema';
import { Attempt, AttemptSchema } from '../attempts/schemas/attempt.schema';
import {
  Proctoring,
  ProctoringSchema,
} from '../proctoring/schemas/proctoring.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Exam.name, schema: ExamSchema },
      { name: Attempt.name, schema: AttemptSchema },
      { name: Proctoring.name, schema: ProctoringSchema },
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}