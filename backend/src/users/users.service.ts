
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';

import {
  User,
  UserDocument,
  UserRole,
  UserAccountStatus,
} from './schemas/user.schema';

import { CreateUserDto } from './dto/create-user.dto';
import { AdminUpdateUserDto } from './dto/admin-update-user.dto';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';

import {
  Attempt,
  AttemptDocument,
} from '../attempts/schemas/attempt.schema';

import {
  Exam,
  ExamDocument,
} from '../exams/schemas/exam.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,

    @InjectModel(Attempt.name)
    private readonly attemptModel: Model<AttemptDocument>,

    @InjectModel(Exam.name)
    private readonly examModel: Model<ExamDocument>,
  ) {}

  async create(userData: Partial<User>): Promise<UserDocument> {
    const user = new this.userModel(userData);
    return user.save();
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email }).select('+password').exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).select('-password').exec();
  }

  // Admin: return every registered student with their overall exam activity.
  async getAllStudents() {
    const students = await this.userModel
      .find({ role: UserRole.STUDENT })
      .select('_id name email rollNo course status createdAt')
      .sort({ createdAt: -1, name: 1 })
      .lean()
      .exec();

    if (students.length === 0) {
      return [];
    }

    const studentIds = students.map((student) => student._id);

    const activity = await this.attemptModel.aggregate<{
      _id: Types.ObjectId;
      exams: number;
    }>([
      {
        $match: {
          studentId: { $in: studentIds },
        },
      },
      {
        $group: {
          _id: {
            studentId: '$studentId',
            examId: '$examId',
          },
        },
      },
      {
        $group: {
          _id: '$_id.studentId',
          exams: { $sum: 1 },
        },
      },
    ]);

    const examCountByStudent = new Map(
      activity.map((item) => [String(item._id), item.exams]),
    );

    return students.map((student) => ({
      id: String(student._id),
      name: student.name,
      email: student.email,
      rollNo: student.rollNo || 'Not assigned',
      course: student.course || 'Not assigned',
      status: student.status || UserAccountStatus.ACTIVE,
      exams: examCountByStudent.get(String(student._id)) ?? 0,
      createdAt: student.createdAt ?? null,
    }));
  }

  // Admin: return all registered teachers with their exam activity.
  async getAllTeachers() {
    const teachers = await this.userModel
      .find({ role: UserRole.TEACHER })
      .select('_id name email status createdAt')
      .sort({ createdAt: -1, name: 1 })
      .lean()
      .exec();

    if (teachers.length === 0) {
      return [];
    }

    const teacherIds = teachers.map((teacher) => teacher._id);

    const activity = await this.examModel.aggregate<{
      _id: Types.ObjectId;
      exams: number;
    }>([
      {
        $match: {
          createdBy: { $in: teacherIds },
        },
      },
      {
        $group: {
          _id: '$createdBy',
          exams: { $sum: 1 },
        },
      },
    ]);

    const examCountByTeacher = new Map(
      activity.map((item) => [String(item._id), item.exams]),
    );

    return teachers.map((teacher) => ({
      id: String(teacher._id),
      name: teacher.name,
      email: teacher.email,
      status: teacher.status || UserAccountStatus.ACTIVE,
      exams: examCountByTeacher.get(String(teacher._id)) ?? 0,
      createdAt: teacher.createdAt ?? null,
    }));
  }

  async getStudentsForTeacher(teacherId: string) {
    if (!Types.ObjectId.isValid(teacherId)) {
      throw new BadRequestException('Invalid teacher ID');
    }

    const teacherExams = await this.examModel
      .find({ createdBy: new Types.ObjectId(teacherId) })
      .select('_id')
      .lean()
      .exec();

    const examIds = teacherExams.map((exam) => exam._id);

    const examCountByStudent = new Map<string, number>();

    if (examIds.length > 0) {
      const activity = await this.attemptModel.aggregate<{
        _id: Types.ObjectId;
        exams: number;
      }>([
        {
          $match: {
            examId: { $in: examIds },
          },
        },
        {
          $group: {
            _id: {
              studentId: '$studentId',
              examId: '$examId',
            },
          },
        },
        {
          $group: {
            _id: '$_id.studentId',
            exams: { $sum: 1 },
          },
        },
      ]);

      activity.forEach((item) => {
        examCountByStudent.set(String(item._id), item.exams);
      });
    }

    const students = await this.userModel
      .find({ role: UserRole.STUDENT })
      .select('_id name email rollNo course status')
      .sort({ name: 1 })
      .lean()
      .exec();

    return students.map((student) => ({
      id: String(student._id),
      name: student.name,
      email: student.email,
      rollNo: student.rollNo || 'Not assigned',
      course: student.course || 'Not assigned',
      status: student.status || UserAccountStatus.ACTIVE,
      exams: examCountByStudent.get(String(student._id)) ?? 0,
    }));
  }

  async getPreferences(userId: string) {
    const user = await this.userModel
      .findById(userId)
      .select('preferences')
      .exec();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      preferences: {
        emailNotifications:
          user.preferences?.emailNotifications ?? true,
        examReminders:
          user.preferences?.examReminders ?? true,
        soundAlerts:
          user.preferences?.soundAlerts ?? false,
      },
    };
  }

  async updatePreferences(
    userId: string,
    dto: UpdatePreferencesDto,
  ) {
    const user = await this.userModel
      .findByIdAndUpdate(
        userId,
        {
          $set: {
            'preferences.emailNotifications':
              dto.emailNotifications,
            'preferences.examReminders':
              dto.examReminders,
            'preferences.soundAlerts':
              dto.soundAlerts,
          },
        },
        { new: true, runValidators: true },
      )
      .select('preferences')
      .exec();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      message: 'Preferences saved successfully',
      preferences: {
        emailNotifications:
          user.preferences?.emailNotifications ?? true,
        examReminders:
          user.preferences?.examReminders ?? true,
        soundAlerts:
          user.preferences?.soundAlerts ?? false,
      },
    };
  }

  async adminUpdateUser(
    userId: string,
    dto: AdminUpdateUserDto,
  ) {
    const updates: {
      name?: string;
      email?: string;
    } = {};

    if (dto.name !== undefined) {
      updates.name = dto.name.trim();

      if (!updates.name) {
        throw new BadRequestException('Name cannot be empty');
      }
    }

    if (dto.email !== undefined) {
      updates.email = dto.email.trim().toLowerCase();
    }

    if (Object.keys(updates).length === 0) {
      throw new BadRequestException('No changes provided');
    }

    if (updates.email) {
      const existingUser = await this.userModel.findOne({
        email: updates.email,
        _id: { $ne: userId },
      });

      if (existingUser) {
        throw new ConflictException('Email already registered');
      }
    }

    const user = await this.userModel
      .findByIdAndUpdate(
        userId,
        { $set: updates },
        { new: true, runValidators: true },
      )
      .select('-password')
      .exec();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      message: 'User updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async createUser(createUserDto: CreateUserDto) {
    const existingUser = await this.userModel.findOne({
      email: createUserDto.email,
    });

    if (existingUser) {
      throw new ConflictException(
        'User with this email already exists',
      );
    }

    const hashedPassword = await bcrypt.hash(
      createUserDto.password,
      10,
    );

    const user = new this.userModel({
      name: createUserDto.name,
      email: createUserDto.email,
      password: hashedPassword,
      role: createUserDto.role,
    });

    const savedUser = await user.save();

    return {
      message: 'User created successfully',
      user: {
        id: savedUser._id,
        name: savedUser.name,
        email: savedUser.email,
        role: savedUser.role,
      },
    };
  }
}