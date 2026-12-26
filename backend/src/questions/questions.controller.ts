
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { QuestionsService } from './questions.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('questions')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('teacher', 'admin')
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Post()
  async create(
    @Body() dto: CreateQuestionDto,
    @CurrentUser() user: any,
  ) {
    return this.questionsService.create(dto, user.id);
  }

  @Post('seed-dummy')
  @Roles('teacher')
  async seedDummyQuestions(@CurrentUser() user: any) {
    return this.questionsService.seedDummyQuestions(user.id);
  }

  @Get()
  async findAll(@CurrentUser() user: any) {
    return this.questionsService.findAll(user);
  }

  @Get('stats')
  async getStats(@CurrentUser() user: any) {
    return this.questionsService.getStats(user);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: CreateQuestionDto,
    @CurrentUser() user: any,
  ) {
    return this.questionsService.update(id, dto, user);
  }

  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.questionsService.remove(id, user);
  }
}
