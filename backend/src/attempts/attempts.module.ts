import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { AttemptsController } from './attempts.controller';
import { AttemptsService } from './attempts.service';
import { Attempt, AttemptSchema } from './schemas/attempt.schema';
import { FaceIdentityModule } from '../face-identity/face-identity.module';
import { ExamsModule } from '../exams/exams.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Attempt.name,
        schema: AttemptSchema,
      },
    ]),
    FaceIdentityModule,
    ExamsModule,
  ],
  controllers: [AttemptsController],
  providers: [AttemptsService],
  exports: [AttemptsService],
})
export class AttemptsModule {}
