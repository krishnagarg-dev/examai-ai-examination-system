import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { ResultsController } from './results.controller';
import { ResultsService } from './results.service';

import { Attempt, AttemptSchema } from '../attempts/schemas/attempt.schema';
import { Exam, ExamSchema } from '../exams/schemas/exam.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Attempt.name, schema: AttemptSchema },
      { name: Exam.name, schema: ExamSchema },
    ]),
  ],
  controllers: [ResultsController],
  providers: [ResultsService],
  exports: [ResultsService],
})
export class ResultsModule {}