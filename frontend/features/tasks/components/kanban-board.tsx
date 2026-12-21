"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTasks } from "../task.hooks";
import type { Task, TaskStatus } from "../types";
import { KanbanColumn } from "./kanban-column";

const columns: { status: TaskStatus; title: string }[] = [
  { status: "TODO", title: "To Do" },
  { status: "IN_PROGRESS", title: "In Progress" },
  { status: "DONE", title: "Done" },
];

type KanbanBoardProps = {
  onAddTask?: (status: TaskStatus) => void;
};

function BoardHeading() {
  return (
    <div>
      <h1 className="text-lg font-semibold tracking-tight">Board</h1>
      <p className="text-sm text-muted-foreground">
        A quick overview of what is in motion.
      </p>
    </div>
  );
}

function ColumnSkeleton({ title }: { title: string }) {
  return (
    <section className="flex w-[min(85vw,320px)] shrink-0 flex-col rounded-2xl border bg-muted/40 p-3 lg:w-auto lg:flex-1">
      <div className="mb-3 flex items-center gap-2 px-1">
        <span className="size-2.5 rounded-full bg-muted-foreground/20" />
        <h2 className="text-sm font-semibold">{title}</h2>
        <Skeleton className="h-5 w-6 rounded-full" />
      </div>
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="rounded-xl border bg-card p-3.5">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="mt-2 h-3 w-full" />
            <Skeleton className="mt-1.5 h-3 w-5/6" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function KanbanBoard({ onAddTask }: KanbanBoardProps) {
  const { data, isLoading, isError, error, refetch } = useTasks();
  const tasks = data ?? [];

  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = {
      TODO: [],
      IN_PROGRESS: [],
      DONE: [],
    };

    for (const task of tasks) {
      grouped[task.status].push(task);
    }

    for (const status of Object.keys(grouped) as TaskStatus[]) {
      grouped[status].sort((a, b) => a.position - b.position);
    }

    return grouped;
  }, [tasks]);

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
        <BoardHeading />
        <div className="flex min-h-0 flex-1 gap-4 overflow-x-auto pb-2">
          {columns.map((column) => (
            <ColumnSkeleton key={column.status} title={column.title} />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
        <BoardHeading />
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/30 p-8 text-center">
          <p className="text-sm font-medium">Could not load tasks</p>
          <p className="mt-1 text-sm text-muted-foreground">{error.message}</p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
      <BoardHeading />
      <div className="flex min-h-0 flex-1 gap-4 overflow-x-auto pb-2">
        {columns.map((column) => (
          <KanbanColumn
            key={column.status}
            title={column.title}
            status={column.status}
            tasks={tasksByStatus[column.status]}
            onAddTask={onAddTask}
          />
        ))}
      </div>
    </div>
  );
}
