
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import {
  Question,
  QuestionDocument,
  QuestionType,
} from './schemas/question.schema';
import { CreateQuestionDto } from './dto/create-question.dto';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectModel(Question.name)
    private readonly questionModel: Model<QuestionDocument>,
  ) {}

  private validateQuestion(dto: CreateQuestionDto) {
    if (dto.type === QuestionType.MCQ) {
      if (!dto.options || dto.options.length < 2) {
        throw new BadRequestException(
          'MCQ questions require at least two options',
        );
      }

      const values = dto.options.map((option) => option.value);

      if (new Set(values).size !== values.length) {
        throw new BadRequestException('Option values must be unique');
      }

      if (!dto.correctAnswer || !values.includes(dto.correctAnswer)) {
        throw new BadRequestException(
          'Correct answer must match one of the option values',
        );
      }
    } else if (dto.options?.length) {
      throw new BadRequestException(
        'Descriptive questions cannot have MCQ options',
      );
    }

    if (!Number.isFinite(dto.marks) || dto.marks < 1) {
      throw new BadRequestException('Marks must be at least 1');
    }
  }

  async create(dto: CreateQuestionDto, userId: string) {
    this.validateQuestion(dto);

    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid teacher ID');
    }

    return this.questionModel.create({
      ...dto,
      question: dto.question.trim(),
      subject: dto.subject.trim(),
      createdBy: new Types.ObjectId(userId),
    });
  }

  async seedDummyQuestions(userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid teacher ID');
    }

    const teacherId = new Types.ObjectId(userId);

    const samples = [
      {
        question: 'Which data structure follows the LIFO principle?',
        subject: 'Data Structures & Algorithms',
        type: QuestionType.MCQ,
        options: [
          { text: 'Queue', value: 'A' },
          { text: 'Stack', value: 'B' },
          { text: 'Linked List', value: 'C' },
          { text: 'Tree', value: 'D' },
        ],
        correctAnswer: 'B',
        explanation: 'A stack follows Last In, First Out.',
        difficulty: 'Easy',
        marks: 2,
      },
      {
        question: 'What is the time complexity of binary search?',
        subject: 'Data Structures & Algorithms',
        type: QuestionType.MCQ,
        options: [
          { text: 'O(n)', value: 'A' },
          { text: 'O(n²)', value: 'B' },
          { text: 'O(log n)', value: 'C' },
          { text: 'O(1)', value: 'D' },
        ],
        correctAnswer: 'C',
        explanation: 'Binary search halves the search space each iteration.',
        difficulty: 'Medium',
        marks: 2,
      },
      {
        question: 'Explain the difference between a stack and a queue.',
        subject: 'Data Structures & Algorithms',
        type: QuestionType.DESCRIPTIVE,
        options: [],
        explanation: '',
        difficulty: 'Easy',
        marks: 5,
      },
      {
        question: 'Which keyword is used to inherit a class in Java?',
        subject: 'Java Programming',
        type: QuestionType.MCQ,
        options: [
          { text: 'implements', value: 'A' },
          { text: 'extends', value: 'B' },
          { text: 'inherits', value: 'C' },
          { text: 'super', value: 'D' },
        ],
        correctAnswer: 'B',
        explanation: 'The extends keyword establishes class inheritance.',
        difficulty: 'Easy',
        marks: 2,
      },
      {
        question: 'What is the purpose of JVM in Java?',
        subject: 'Java Programming',
        type: QuestionType.DESCRIPTIVE,
        options: [],
        explanation: '',
        difficulty: 'Medium',
        marks: 5,
      },
      {
        question: 'Which SQL command is used to retrieve records?',
        subject: 'DBMS',
        type: QuestionType.MCQ,
        options: [
          { text: 'INSERT', value: 'A' },
          { text: 'UPDATE', value: 'B' },
          { text: 'SELECT', value: 'C' },
          { text: 'DELETE', value: 'D' },
        ],
        correctAnswer: 'C',
        explanation: 'SELECT retrieves records from database tables.',
        difficulty: 'Easy',
        marks: 2,
      },
      {
        question: 'Explain normalization and its importance in DBMS.',
        subject: 'DBMS',
        type: QuestionType.DESCRIPTIVE,
        options: [],
        explanation: '',
        difficulty: 'Hard',
        marks: 5,
      },
      {
        question: 'Which scheduling algorithm uses a time quantum?',
        subject: 'Operating Systems',
        type: QuestionType.MCQ,
        options: [
          { text: 'FCFS', value: 'A' },
          { text: 'Round Robin', value: 'B' },
          { text: 'SJF', value: 'C' },
          { text: 'Priority Scheduling', value: 'D' },
        ],
        correctAnswer: 'B',
        explanation: 'Round Robin assigns each process a fixed time quantum.',
        difficulty: 'Medium',
        marks: 2,
      },
      {
        question: 'What is the difference between a process and a thread?',
        subject: 'Operating Systems',
        type: QuestionType.DESCRIPTIVE,
        options: [],
        explanation: '',
        difficulty: 'Medium',
        marks: 5,
      },
      {
        question: 'Which layer of the OSI model is responsible for routing?',
        subject: 'Computer Networks',
        type: QuestionType.MCQ,
        options: [
          { text: 'Physical Layer', value: 'A' },
          { text: 'Data Link Layer', value: 'B' },
          { text: 'Network Layer', value: 'C' },
          { text: 'Transport Layer', value: 'D' },
        ],
        correctAnswer: 'C',
        explanation: 'The Network Layer handles logical addressing and routing.',
        difficulty: 'Medium',
        marks: 2,
      },
    ];

    const sampleTexts = samples.map((item) => item.question);

    const existingQuestions = await this.questionModel.find({
      createdBy: teacherId,
      question: { $in: sampleTexts },
    });

    const existingTexts = new Set(
      existingQuestions.map((item) => item.question),
    );

    const missingQuestions = samples
      .filter((item) => !existingTexts.has(item.question))
      .map((item) => ({
        ...item,
        createdBy: teacherId,
        isActive: true,
      }));

    if (existingQuestions.length > 0) {
      await this.questionModel.updateMany(
        {
          createdBy: teacherId,
          question: { $in: sampleTexts },
        },
        { $set: { isActive: true } },
      );
    }

    const inserted = missingQuestions.length
      ? await this.questionModel.insertMany(missingQuestions)
      : [];

    return {
      message: 'Sample questions synchronized successfully.',
      inserted: inserted.length,
      activated: existingQuestions.length,
      total: samples.length,
    };
  }

  async findAll(user: { id: string; role: string }) {
    if (!Types.ObjectId.isValid(user.id)) {
      throw new BadRequestException('Invalid user ID');
    }

    const filter =
      user.role === 'admin'
        ? { isActive: true }
        : {
            createdBy: new Types.ObjectId(user.id),
            isActive: true,
          };

    const questions = await this.questionModel
      .find(filter)
      .sort({ createdAt: -1 })
      .exec();

    console.log('Question Bank Debug:', {
      userId: user.id,
      role: user.role,
      count: questions.length,
    });

    return questions;
  }

  async getStats(user: { id: string; role: string }) {
    if (!Types.ObjectId.isValid(user.id)) {
      throw new BadRequestException('Invalid user ID');
    }

    const filter =
      user.role === 'admin'
        ? { isActive: true }
        : {
            createdBy: new Types.ObjectId(user.id),
            isActive: true,
          };

    const [total, mcq, descriptive] = await Promise.all([
      this.questionModel.countDocuments(filter),
      this.questionModel.countDocuments({
        ...filter,
        type: QuestionType.MCQ,
      }),
      this.questionModel.countDocuments({
        ...filter,
        type: QuestionType.DESCRIPTIVE,
      }),
    ]);

    return { total, mcq, descriptive };
  }

  async update(
    id: string,
    dto: CreateQuestionDto,
    user: { id: string; role: string },
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid question ID');
    }

    this.validateQuestion(dto);

    const filter: Record<string, unknown> = { _id: id };

    if (user.role !== 'admin') {
      filter.createdBy = user.id;
    }

    const question = await this.questionModel.findOneAndUpdate(
      filter,
      {
        ...dto,
        question: dto.question.trim(),
        subject: dto.subject.trim(),
      },
      { new: true, runValidators: true },
    );

    if (!question) {
      throw new NotFoundException('Question not found');
    }

    return question;
  }

  async remove(
    id: string,
    user: { id: string; role: string },
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid question ID');
    }

    const filter: Record<string, unknown> = { _id: id };

    if (user.role !== 'admin') {
      filter.createdBy = user.id;
    }

    const question = await this.questionModel.findOneAndUpdate(
      filter,
      { isActive: false },
      { new: true },
    );

    if (!question) {
      throw new NotFoundException('Question not found');
    }

    return { message: 'Question deleted successfully' };
  }
}
