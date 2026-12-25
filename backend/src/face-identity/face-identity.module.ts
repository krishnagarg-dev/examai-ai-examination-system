
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { AiModule } from '../ai/ai.module';

import {
  FaceEnrollment,
  FaceEnrollmentSchema,
} from '../proctoring/schemas/face-enrollment.schema';

import {
  FaceVerification,
  FaceVerificationSchema,
} from '../proctoring/schemas/face-verification.schema';

import { FaceIdentityController } from './face-identity.controller';
import { FaceIdentityService } from './face-identity.service';

@Module({
  imports: [
    AiModule,
    MongooseModule.forFeature([
      {
        name: FaceEnrollment.name,
        schema: FaceEnrollmentSchema,
      },
      {
        name: FaceVerification.name,
        schema: FaceVerificationSchema,
      },
    ]),
  ],
  controllers: [FaceIdentityController],
  providers: [FaceIdentityService],
  exports: [FaceIdentityService],
})
export class FaceIdentityModule {}
