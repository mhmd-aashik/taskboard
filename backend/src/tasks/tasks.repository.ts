import { Inject, Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { DRIZZLE_DB, type Database } from '../database/database.module.js';
import { tasks } from '../database/schema.js';
import type { CreateTaskDto } from './dto/create-task.dto.js';
import type { UpdateTaskDto } from './dto/update-task.dto.js';

export type Task = typeof tasks.$inferSelect;

@Injectable()
export class TasksRepository {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  findAll(): Promise<Task[]> {
    return this.db
      .select()
      .from(tasks)
      .orderBy(asc(tasks.status), asc(tasks.position));
  }

  async findById(id: string): Promise<Task | undefined> {
    const [task] = await this.db
      .select()
      .from(tasks)
      .where(eq(tasks.id, id))
      .limit(1);

    return task;
  }

  async create(dto: CreateTaskDto): Promise<Task> {
    const [task] = await this.db
      .insert(tasks)
      .values({
        title: dto.title,
        description: dto.description ?? null,
        status: dto.status ?? 'TODO',
        position: dto.position,
      })
      .returning();

    return task;
  }

  async update(id: string, dto: UpdateTaskDto): Promise<Task | undefined> {
    const changes: Partial<typeof tasks.$inferInsert> = {};

    if (dto.title !== undefined) changes.title = dto.title;
    if (dto.description !== undefined) changes.description = dto.description;
    if (dto.status !== undefined) changes.status = dto.status;
    if (dto.position !== undefined) changes.position = dto.position;

    if (Object.keys(changes).length === 0) {
      return this.findById(id);
    }

    const [task] = await this.db
      .update(tasks)
      .set({ ...changes, updatedAt: new Date() })
      .where(eq(tasks.id, id))
      .returning();

    return task;
  }

  async delete(id: string): Promise<Task | undefined> {
    const [task] = await this.db
      .delete(tasks)
      .where(eq(tasks.id, id))
      .returning();

    return task;
  }
}
