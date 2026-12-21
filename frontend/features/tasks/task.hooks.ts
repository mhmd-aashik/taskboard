"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createTask,
  deleteTask,
  getTasks,
  reorderTask,
  updateTask,
  type CreateTaskInput,
  type ReorderTaskInput,
  type UpdateTaskInput,
} from "./task.api";
import { moveTask } from "./task.utils";
import type { Task } from "./types";

export const taskKeys = {
  all: ["tasks"] as const,
};

export function useTasks() {
  return useQuery({
    queryKey: taskKeys.all,
    queryFn: getTasks,
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTaskInput) => createTask(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: taskKeys.all });
      toast.success("Task created");
    },
    onError: (error) => {
      toast.error("Could not create task", {
        description: error.message,
      });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTaskInput }) =>
      updateTask(id, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: taskKeys.all });
      toast.success("Task updated");
    },
    onError: (error) => {
      toast.error("Could not update task", {
        description: error.message,
      });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: taskKeys.all });
      toast.success("Task deleted");
    },
    onError: (error) => {
      toast.error("Could not delete task", {
        description: error.message,
      });
    },
  });
}

export function useReorderTask() {
  const queryClient = useQueryClient();

  return useMutation<Task[], Error, ReorderTaskInput, {
    previousTasks: Task[] | undefined;
  }>({
    mutationFn: (input) => reorderTask(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });

      const previousTasks = queryClient.getQueryData<Task[]>(taskKeys.all);
      if (previousTasks) {
        queryClient.setQueryData<Task[]>(
          taskKeys.all,
          moveTask(
            previousTasks,
            input.taskId,
            input.targetStatus,
            input.targetPosition,
          ),
        );
      }

      return { previousTasks };
    },
    onError: (error, _input, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(taskKeys.all, context.previousTasks);
      }

      toast.error("Could not reorder task", {
        description: error.message,
      });
    },
    onSuccess: (updatedTasks) => {
      queryClient.setQueryData<Task[]>(taskKeys.all, (current) => {
        if (!current) {
          return updatedTasks;
        }

        const updatedById = new Map(
          updatedTasks.map((task) => [task.id, task]),
        );

        return current.map((task) => updatedById.get(task.id) ?? task);
      });
    },
  });
}
