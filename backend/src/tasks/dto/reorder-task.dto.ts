import { IsIn, IsInt, IsUUID, Min } from 'class-validator';
import { taskStatuses, type TaskStatus } from '../../database/schema.js';

export class ReorderTaskDto {
  @IsUUID()
  taskId: string;

  @IsIn(taskStatuses)
  targetStatus: TaskStatus;

  @IsInt()
  @Min(0)
  targetPosition: number;
}
