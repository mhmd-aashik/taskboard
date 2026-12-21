import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, gt, inArray, max, sql } from 'drizzle-orm';
import { DRIZZLE_DB, type Database } from '../database/database.module.js';
import { tasks, type TaskStatus } from '../database/schema.js';
import type { CreateTaskDto } from './dto/create-task.dto.js';
import type { ReorderTaskDto } from './dto/reorder-task.dto.js';
import type { UpdateTaskDto } from './dto/update-task.dto.js';

export type Task = typeof tasks.$inferSelect;

export type ReorderResult =
  | { status: 'ok'; tasks: Task[] }
  | { status: 'not-found' }
  | { status: 'invalid-position'; maxPosition: number };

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
    const status = dto.status ?? 'TODO';

    return this.db.transaction(async (tx) => {
      const [result] = await tx
        .select({ maxPosition: max(tasks.position) })
        .from(tasks)
        .where(eq(tasks.status, status));

      const position = (result?.maxPosition ?? -1) + 1;

      const [task] = await tx
        .insert(tasks)
        .values({
          title: dto.title,
          description: dto.description ?? null,
          status,
          position,
        })
        .returning();

      return task;
    });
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
    return this.db.transaction(async (tx) => {
      const [task] = await tx.delete(tasks).where(eq(tasks.id, id)).returning();

      if (!task) {
        return undefined;
      }

      await tx
        .update(tasks)
        .set({
          position: sql`${tasks.position} - 1`,
          updatedAt: new Date(),
        })
        .where(
          and(eq(tasks.status, task.status), gt(tasks.position, task.position)),
        );

      return task;
    });
  }

  async reorder(dto: ReorderTaskDto): Promise<ReorderResult> {
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(hashtext('flowboard:tasks:reorder')::bigint)`,
      );

      const [task] = await tx
        .select()
        .from(tasks)
        .where(eq(tasks.id, dto.taskId))
        .for('update');

      if (!task) {
        return { status: 'not-found' };
      }

      const statuses: TaskStatus[] =
        task.status === dto.targetStatus
          ? [task.status]
          : [task.status, dto.targetStatus];

      const affectedTasks = await tx
        .select()
        .from(tasks)
        .where(inArray(tasks.status, statuses))
        .orderBy(asc(tasks.position))
        .for('update');

      const sourceTasks = affectedTasks.filter((t) => t.status === task.status);
      const targetTasks =
        task.status === dto.targetStatus
          ? sourceTasks
          : affectedTasks.filter((t) => t.status === dto.targetStatus);

      const maxTargetPosition =
        task.status === dto.targetStatus
          ? targetTasks.length - 1
          : targetTasks.length;

      if (dto.targetPosition < 0 || dto.targetPosition > maxTargetPosition) {
        return { status: 'invalid-position', maxPosition: maxTargetPosition };
      }

      const nextPositions = new Map<
        string,
        { status: TaskStatus; position: number }
      >();

      if (task.status === dto.targetStatus) {
        const ordered = [...sourceTasks];
        const currentIndex = ordered.findIndex((t) => t.id === task.id);
        const [moved] = ordered.splice(currentIndex, 1);
        ordered.splice(dto.targetPosition, 0, moved);

        ordered.forEach((t, index) => {
          nextPositions.set(t.id, { status: task.status, position: index });
        });
      } else {
        const source = sourceTasks.filter((t) => t.id !== task.id);
        source.forEach((t, index) => {
          nextPositions.set(t.id, { status: task.status, position: index });
        });

        const target = [...targetTasks];
        target.splice(dto.targetPosition, 0, task);
        target.forEach((t, index) => {
          nextPositions.set(t.id, {
            status: dto.targetStatus,
            position: index,
          });
        });
      }

      const taskById = new Map(affectedTasks.map((t) => [t.id, t]));
      const now = new Date();

      for (const [id, next] of nextPositions) {
        const current = taskById.get(id);

        if (
          !current ||
          (current.status === next.status && current.position === next.position)
        ) {
          continue;
        }

        await tx
          .update(tasks)
          .set({
            status: next.status,
            position: next.position,
            updatedAt: now,
          })
          .where(eq(tasks.id, id));
      }

      const updatedTasks = await tx
        .select()
        .from(tasks)
        .where(inArray(tasks.status, statuses))
        .orderBy(asc(tasks.status), asc(tasks.position));

      return { status: 'ok', tasks: updatedTasks };
    });
  }
}
