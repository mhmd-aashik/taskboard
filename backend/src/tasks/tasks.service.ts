import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreateTaskDto } from './dto/create-task.dto.js';
import type { ReorderTaskDto } from './dto/reorder-task.dto.js';
import type { UpdateTaskDto } from './dto/update-task.dto.js';
import { TasksRepository, type Task } from './tasks.repository.js';

@Injectable()
export class TasksService {
  constructor(private readonly repository: TasksRepository) {}

  findAll(): Promise<Task[]> {
    return this.repository.findAll();
  }

  async findById(id: string): Promise<Task> {
    const task = await this.repository.findById(id);

    if (!task) {
      throw new NotFoundException(`Task with id "${id}" not found`);
    }

    return task;
  }

  create(dto: CreateTaskDto): Promise<Task> {
    return this.repository.create({
      title: dto.title,
      description: dto.description,
      status: dto.status ?? 'TODO',
    });
  }

  async update(id: string, dto: UpdateTaskDto): Promise<Task> {
    const task = await this.repository.update(id, dto);

    if (!task) {
      throw new NotFoundException(`Task with id "${id}" not found`);
    }

    return task;
  }

  async delete(id: string): Promise<Task> {
    const task = await this.repository.delete(id);

    if (!task) {
      throw new NotFoundException(`Task with id "${id}" not found`);
    }

    return task;
  }

  async reorder(dto: ReorderTaskDto): Promise<Task[]> {
    const result = await this.repository.reorder(dto);

    if (result.status === 'not-found') {
      throw new NotFoundException(`Task with id "${dto.taskId}" not found`);
    }

    if (result.status === 'invalid-position') {
      throw new BadRequestException(
        `targetPosition must be between 0 and ${result.maxPosition}`,
      );
    }

    return result.tasks;
  }
}
