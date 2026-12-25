
import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  BadGatewayException,
  RequestTimeoutException,
  ServiceUnavailableException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GenerateQuestionDto } from './dto/generate-question.dto';

interface ProctoringDetection {
  type: string;
  confidence: number;
}

interface ProctoringInferenceResult {
  detections: ProctoringDetection[];
  modelVersion: string;
}

interface FaceEmbeddingResult {
  embedding: number[];
  modelVersion: string;
  dimensions: number;
}

interface FaceVerificationResult {
  verified: boolean;
  similarity: number;
  threshold: number;
  modelVersion: string;
}

@Injectable()
export class AiService {
  constructor(private readonly configService: ConfigService) {}

  async generateQuestion(dto: GenerateQuestionDto): Promise<unknown> {
    const response = await this.makeRequest(
      `${this.getBaseUrl()}/v1/questions/generate`,
      this.getApiKey(),
      dto,
      this.getTimeout(),
    );

    const data: unknown = await this.readJson(response);

    if (!this.isRecord(data) || !('status' in data)) {
      throw new InternalServerErrorException(
        'AI service returned an invalid response',
      );
    }

    return data;
  }

  async proctoringInference(input: {
    frameData: string;
    modelVersion: string;
  }): Promise<ProctoringInferenceResult> {
    const response = await this.makeRequest(
      `${this.getBaseUrl()}/v1/proctoring/inference`,
      this.getApiKey(),
      input,
      this.getTimeout(),
    );

    const data: unknown = await this.readJson(response);

    if (
      !this.isRecord(data) ||
      !Array.isArray(data.detections) ||
      typeof data.modelVersion !== 'string'
    ) {
      throw new InternalServerErrorException(
        'AI proctoring service returned an invalid response',
      );
    }

    const detections: ProctoringDetection[] = [];

    for (const detection of data.detections) {
      if (
        !this.isRecord(detection) ||
        typeof detection.type !== 'string' ||
        typeof detection.confidence !== 'number' ||
        !Number.isFinite(detection.confidence) ||
        detection.confidence < 0 ||
        detection.confidence > 1
      ) {
        throw new InternalServerErrorException(
          'AI proctoring service returned an invalid detection',
        );
      }

      detections.push({
        type: detection.type,
        confidence: detection.confidence,
      });
    }

    return {
      detections,
      modelVersion: data.modelVersion,
    };
  }

  async extractFaceEmbedding(
    frameData: string,
  ): Promise<FaceEmbeddingResult> {
    const response = await this.makeRequest(
      `${this.getBaseUrl()}/v1/face/extract`,
      this.getApiKey(),
      { frameData },
      this.getTimeout(),
    );

    const data: unknown = await this.readJson(response);

    if (
      !this.isRecord(data) ||
      !Array.isArray(data.embedding) ||
      data.embedding.length !== 512 ||
      !data.embedding.every(
        (value) =>
          typeof value === 'number' && Number.isFinite(value),
      ) ||
      data.modelVersion !== 'insightface-buffalo_l-v1' ||
      data.dimensions !== 512
    ) {
      throw new InternalServerErrorException(
        'AI service returned an invalid face embedding',
      );
    }

    return {
      embedding: data.embedding as number[],
      modelVersion: data.modelVersion,
      dimensions: data.dimensions,
    };
  }

  async verifyFace(input: {
    frameData: string;
    referenceEmbedding: number[];
  }): Promise<FaceVerificationResult> {
    if (
      input.referenceEmbedding.length !== 512 ||
      !input.referenceEmbedding.every(
        (value) =>
          typeof value === 'number' && Number.isFinite(value),
      )
    ) {
      throw new BadRequestException('Invalid reference face embedding');
    }

    const response = await this.makeRequest(
      `${this.getBaseUrl()}/v1/face/verify`,
      this.getApiKey(),
      input,
      this.getTimeout(),
    );

    const data: unknown = await this.readJson(response);

    if (
      !this.isRecord(data) ||
      typeof data.verified !== 'boolean' ||
      typeof data.similarity !== 'number' ||
      !Number.isFinite(data.similarity) ||
      data.similarity < -1 ||
      data.similarity > 1 ||
      typeof data.threshold !== 'number' ||
      !Number.isFinite(data.threshold) ||
      typeof data.modelVersion !== 'string'
    ) {
      throw new InternalServerErrorException(
        'AI service returned an invalid face verification response',
      );
    }

    return {
      verified: data.verified,
      similarity: data.similarity,
      threshold: data.threshold,
      modelVersion: data.modelVersion,
    };
  }

  private getBaseUrl(): string {
    return this.configService
      .getOrThrow<string>('AI_SERVICE_URL')
      .replace(/\/+$/, '');
  }

  private getApiKey(): string {
    return this.configService.getOrThrow<string>(
      'AI_SERVICE_API_KEY',
    );
  }

  private async makeRequest(
    url: string,
    apiKey: string,
    body: unknown,
    timeout: number,
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': apiKey,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        if (
          response.status === 502 ||
          response.status === 503 ||
          response.status === 504
        ) {
          throw new BadGatewayException(
            'AI service is temporarily unavailable',
          );
        }

        throw new HttpException(
          `AI service request failed with status ${response.status}`,
          response.status >= 400 && response.status < 500
            ? response.status
            : 502,
        );
      }

      return response;
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        throw error;
      }

      if (
        error instanceof Error &&
        error.name === 'AbortError'
      ) {
        throw new RequestTimeoutException(
          'AI service request timed out',
        );
      }

      throw new ServiceUnavailableException(
        'Unable to connect to AI service',
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private async readJson(response: Response): Promise<unknown> {
    try {
      return await response.json();
    } catch {
      throw new InternalServerErrorException(
        'AI service returned invalid JSON',
      );
    }
  }

  private getTimeout(): number {
    const configured = Number(
      this.configService.get<string>('AI_SERVICE_TIMEOUT') ?? 10000,
    );

    if (!Number.isFinite(configured) || configured <= 0) {
      return 10000;
    }

    return configured;
  }

  private isRecord(
    value: unknown,
  ): value is Record<string, any> {
    return (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value)
    );
  }
}
