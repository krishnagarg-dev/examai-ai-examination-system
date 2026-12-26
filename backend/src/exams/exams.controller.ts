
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

import { ExamsService } from './exams.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('exams')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ExamsController {
  constructor(private readonly examsService: ExamsService) {}

  @Post()
  @Roles('admin', 'teacher')
  create(@Body() dto: any, @CurrentUser() user: any) {
    return this.examsService.create(dto, {
      id: user.id,
      role: user.role,
    });
  }

  @Get()
  @Roles('admin', 'teacher', 'student')
  findAll(@CurrentUser() user: any) {
    return this.examsService.findAll(user);
  }

  @Get(':id')
  @Roles('admin', 'teacher', 'student')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.examsService.findOne(id, user);
  }

  @Patch(':id')
  @Roles('admin', 'teacher')
  update(
    @Param('id') id: string,
    @Body() dto: any,
    @CurrentUser() user: any,
  ) {
    return this.examsService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles('admin', 'teacher')
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.examsService.remove(id, user);
  }
}
