import { api } from "@/lib/api";
import type { Task, TaskStatus } from "./types";

export type CreateTaskInput = {
  title: string;
  description?: string | null;
  status?: TaskStatus;
};

export type UpdateTaskInput = {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  position?: number;
};

export type ReorderTaskInput = {
  taskId: string;
  targetStatus: TaskStatus;
  targetPosition: number;
};

export async function getTasks(): Promise<Task[]> {
  const { data } = await api.get<Task[]>("/tasks");
  return data;
}

export async function getTask(id: string): Promise<Task> {
  const { data } = await api.get<Task>(`/tasks/${id}`);
  return data;
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const { data } = await api.post<Task>("/tasks", input);
  return data;
}

export async function updateTask(
  id: string,
  input: UpdateTaskInput,
): Promise<Task> {
  const { data } = await api.patch<Task>(`/tasks/${id}`, input);
  return data;
}

export async function deleteTask(id: string): Promise<void> {
  await api.delete(`/tasks/${id}`);
}

export async function reorderTask(input: ReorderTaskInput): Promise<Task[]> {
  const { data } = await api.patch<Task[]>("/tasks/reorder", input);
  return data;
}
