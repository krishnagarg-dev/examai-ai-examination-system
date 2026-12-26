
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

import { FaceIdentityService } from './face-identity.service';
import { EnrollFaceDto } from './dto/enroll-face.dto';
import { VerifyFaceDto } from './dto/verify-face.dto';

@Controller('face-identity')
@UseGuards(JwtAuthGuard)
export class FaceIdentityController {
  constructor(
    private readonly faceIdentityService: FaceIdentityService,
  ) {}

  @Get('status')
  @HttpCode(HttpStatus.OK)
  async getStatus(
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== 'student') {
      throw new ForbiddenException(
        'Only students can use face identity verification',
      );
    }

    return this.faceIdentityService.getEnrollmentStatus(user.id);
  }

  @Post('enroll')
  @HttpCode(HttpStatus.CREATED)
  async enroll(
    @CurrentUser() user: { id: string; role: string },
    @Body() dto: EnrollFaceDto,
  ) {
    if (user.role !== 'student') {
      throw new ForbiddenException(
        'Only students can use face identity verification',
      );
    }

    return this.faceIdentityService.enroll(
      user.id,
      dto.frameData,
    );
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verify(
    @CurrentUser() user: { id: string; role: string },
    @Body() dto: VerifyFaceDto,
  ) {
    if (user.role !== 'student') {
      throw new ForbiddenException(
        'Only students can use face identity verification',
      );
    }

    return this.faceIdentityService.verify(
      user.id,
      dto.examId,
      dto.frameData,
    );
  }
}
