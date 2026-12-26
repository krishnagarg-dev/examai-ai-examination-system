
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { UsersService } from './users.service';
import { AdminUpdateUserDto } from './dto/admin-update-user.dto';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getMe(@CurrentUser() user: any) {
    return this.usersService.findById(user.id);
  }

  @Get('me/preferences')
  @Roles('student')
  async getPreferences(@CurrentUser() user: any) {
    return this.usersService.getPreferences(user.id);
  }

  @Patch('me/preferences')
  @Roles('student')
  async updatePreferences(
    @CurrentUser() user: any,
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.usersService.updatePreferences(user.id, dto);
  }

  @Get('admin/students')
  @Roles('admin')
  async getAllStudents() {
    return this.usersService.getAllStudents();
  }

  @Get('admin/teachers')
  @Roles('admin')
  async getAllTeachers() {
    return this.usersService.getAllTeachers();
  }

  @Get('teacher/students')
  @Roles('teacher')
  async getTeacherStudents(@CurrentUser() user: any) {
    return this.usersService.getStudentsForTeacher(user.id);
  }

  @Get(':id')
  @Roles('admin')
  async findById(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Post()
  @Roles('admin')
  async create(@Body() body: any) {
    return this.usersService.create(body);
  }

  @Patch(':id')
  @Roles('admin')
  async updateUser(
    @Param('id') id: string,
    @Body() dto: AdminUpdateUserDto,
  ) {
    return this.usersService.adminUpdateUser(id, dto);
  }
}
