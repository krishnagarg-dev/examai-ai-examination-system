
import { IsString, MinLength, MaxLength } from 'class-validator';

export class EnrollFaceDto {
  @IsString()
  @MinLength(100)
  @MaxLength(7 * 1024 * 1024)
  frameData!: string;
}
