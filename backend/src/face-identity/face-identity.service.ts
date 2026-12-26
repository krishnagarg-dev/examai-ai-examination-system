
import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { Model, Types } from 'mongoose';

import { AiService } from '../ai/ai.service';
import {
  FaceEnrollment,
  FaceEnrollmentDocument,
} from '../proctoring/schemas/face-enrollment.schema';
import {
  FaceVerification,
  FaceVerificationDocument,
} from '../proctoring/schemas/face-verification.schema';

@Injectable()
export class FaceIdentityService {
  private readonly encryptionKey: Buffer;

  constructor(
    @InjectModel(FaceEnrollment.name)
    private readonly enrollmentModel: Model<FaceEnrollmentDocument>,

    @InjectModel(FaceVerification.name)
    private readonly verificationModel: Model<FaceVerificationDocument>,

    private readonly aiService: AiService,
    configService: ConfigService,
  ) {
    const key = configService.get<string>('FACE_ENCRYPTION_KEY');

    if (!key || !/^[a-fA-F0-9]{64}$/.test(key)) {
      throw new Error(
        'FACE_ENCRYPTION_KEY must be a 64-character hexadecimal key',
      );
    }

    this.encryptionKey = Buffer.from(key, 'hex');
  }

  private encryptEmbedding(embedding: number[]) {
    const iv = randomBytes(12);
    const cipher = createCipheriv(
      'aes-256-gcm',
      this.encryptionKey,
      iv,
    );

    const encrypted = Buffer.concat([
      cipher.update(JSON.stringify(embedding), 'utf8'),
      cipher.final(),
    ]);

    return {
      encryptedEmbedding: encrypted.toString('base64'),
      iv: iv.toString('base64'),
      authTag: cipher.getAuthTag().toString('base64'),
    };
  }

  private decryptEmbedding(enrollment: {
    encryptedEmbedding: string;
    iv: string;
    authTag: string;
  }): number[] {
    try {
      const decipher = createDecipheriv(
        'aes-256-gcm',
        this.encryptionKey,
        Buffer.from(enrollment.iv, 'base64'),
      );

      decipher.setAuthTag(
        Buffer.from(enrollment.authTag, 'base64'),
      );

      const decrypted = Buffer.concat([
        decipher.update(
          Buffer.from(enrollment.encryptedEmbedding, 'base64'),
        ),
        decipher.final(),
      ]);

      const embedding: unknown = JSON.parse(
        decrypted.toString('utf8'),
      );

      if (
        !Array.isArray(embedding) ||
        embedding.length !== 512 ||
        !embedding.every(
          (value) =>
            typeof value === 'number' && Number.isFinite(value),
        )
      ) {
        throw new Error('Invalid decrypted embedding');
      }

      return embedding;
    } catch {
      throw new InternalServerErrorException(
        'Unable to decrypt face enrollment data',
      );
    }
  }


async getEnrollmentStatus(studentId: string) {
  if (!Types.ObjectId.isValid(studentId)) {
    throw new BadRequestException('Invalid student ID');
  }

  const enrollment = await this.enrollmentModel.exists({
    studentId: new Types.ObjectId(studentId),
  });

  return {
    registered: Boolean(enrollment),
    message: enrollment
      ? 'Face is already registered'
      : 'Face registration required',
  };
}


  async enroll(studentId: string, frameData: string) {
    if (!Types.ObjectId.isValid(studentId)) {
      throw new BadRequestException('Invalid student ID');
    }

    const existing = await this.enrollmentModel.findOne({
      studentId: new Types.ObjectId(studentId),
    });

    if (existing) {
      throw new ConflictException(
        'Face is already enrolled. Contact an administrator to reset enrollment.',
      );
    }

    const result = await this.aiService.extractFaceEmbedding(frameData);
    const encrypted = this.encryptEmbedding(result.embedding);

    try {
      await this.enrollmentModel.create({
        studentId: new Types.ObjectId(studentId),
        ...encrypted,
        modelVersion: result.modelVersion,
        enrolledAt: new Date(),
      });
    } catch (error: unknown) {
      // Unique studentId index also protects concurrent enrollments.
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException('Face is already enrolled');
      }

      throw error;
    }

    return {
      enrolled: true,
      modelVersion: result.modelVersion,
      message: 'Face enrollment completed successfully',
    };
  }

  async verify(
    studentId: string,
    examId: string,
    frameData: string,
  ) {
    if (
      !Types.ObjectId.isValid(studentId) ||
      !Types.ObjectId.isValid(examId)
    ) {
      throw new BadRequestException('Invalid student or exam ID');
    }

    const enrollment = await this.enrollmentModel
      .findOne({
        studentId: new Types.ObjectId(studentId),
      })
      .select('+encryptedEmbedding +iv +authTag');

    if (!enrollment) {
      throw new NotFoundException(
        'No face enrollment found. Complete face enrollment first.',
      );
    }

    const referenceEmbedding = this.decryptEmbedding(enrollment);

    const result = await this.aiService.verifyFace({
      frameData,
      referenceEmbedding,
    });

    if (!result.verified) {
      return {
        verified: false,
        similarity: result.similarity,
        message: 'Face identity verification failed',
      };
    }

    // Replace any earlier unused verification for this student/exam.
    await this.verificationModel.deleteMany({
      studentId: new Types.ObjectId(studentId),
      examId: new Types.ObjectId(examId),
      consumedAt: null,
    });

    const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

    await this.verificationModel.create({
      studentId: new Types.ObjectId(studentId),
      examId: new Types.ObjectId(examId),
      verified: true,
      similarity: result.similarity,
      modelVersion: result.modelVersion,
      expiresAt,
      consumedAt: null,
    });

    return {
      verified: true,
      similarity: result.similarity,
      expiresAt,
      message: 'Face identity verified successfully',
    };
  }

  async consumeVerification(
    studentId: string,
    examId: string,
  ): Promise<boolean> {
    if (
      !Types.ObjectId.isValid(studentId) ||
      !Types.ObjectId.isValid(examId)
    ) {
      throw new BadRequestException('Invalid student or exam ID');
    }

    const verification = await this.verificationModel.findOneAndUpdate(
      {
        studentId: new Types.ObjectId(studentId),
        examId: new Types.ObjectId(examId),
        verified: true,
        consumedAt: null,
        expiresAt: { $gt: new Date() },
      },
      {
        $set: { consumedAt: new Date() },
      },
      {
        new: true,
        sort: { createdAt: -1 },
      },
    );

    if (!verification) {
      throw new UnauthorizedException(
        'Valid face verification required before starting the exam',
      );
    }

    return true;
  }
}
