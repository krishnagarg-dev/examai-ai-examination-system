
import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ResultsService } from './results.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('results')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ResultsController {
  constructor(private readonly resultsService: ResultsService) {}

  @Get('teacher')
  @Roles('teacher')
  getTeacherResults(@CurrentUser() user: any) {
    return this.resultsService.getTeacherResults(user.id);
  }

  @Patch('teacher/:attemptId/review')
  @Roles('teacher')
  reviewAttempt(
    @CurrentUser() user: any,
    @Param('attemptId') attemptId: string,
    @Body('answers')
    answers: { questionId: string; marksAwarded: number }[],
  ) {
    return this.resultsService.reviewAttempt(user.id, attemptId, answers);
  }

  @Post('teacher/:examId/publish')
  @Roles('teacher')
  publishResults(
    @CurrentUser() user: any,
    @Param('examId') examId: string,
  ) {
    return this.resultsService.publishResults(user.id, examId);
  }

  @Get('student')
  @Roles('student')
  getStudentResults(@CurrentUser() user: any) {
    return this.resultsService.getStudentResults(user.id);
  }
}
