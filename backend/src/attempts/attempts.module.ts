
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { AttemptsController } from './attempts.controller';
import { AttemptsService } from './attempts.service';
import { Attempt, AttemptSchema } from './schemas/attempt.schema';
import { FaceIdentityModule } from '../face-identity/face-identity.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Attempt.name,
        schema: AttemptSchema,
      },
    ]),
    FaceIdentityModule,
  ],
  controllers: [AttemptsController],
  providers: [AttemptsService],
  exports: [AttemptsService],
})
export class AttemptsModule {}
