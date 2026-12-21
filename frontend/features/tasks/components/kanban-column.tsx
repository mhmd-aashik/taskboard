"use client";

import { useDndContext, useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { Fragment } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus } from "../types";
import { SortableTaskCard } from "./task-card";

const statusDot: Record<TaskStatus, string> = {
  TODO: "bg-slate-400",
  IN_PROGRESS: "bg-amber-500",
  DONE: "bg-emerald-500",
};

type KanbanColumnProps = {
  title: string;
  status: TaskStatus;
  tasks: Task[];
  onAddTask?: (status: TaskStatus) => void;
  dragDisabled?: boolean;
  placeholder?: { task: Task; index: number } | null;
};

function TaskPlaceholder({ task }: { task: Task }) {
  return (
    <div className="rounded-xl border border-dashed border-primary/50 bg-primary/5 p-3.5 text-sm font-medium text-muted-foreground">
      {task.title}
    </div>
  );
}

export function KanbanColumn({
  title,
  status,
  tasks,
  onAddTask,
  dragDisabled = false,
  placeholder,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column-${status}`,
    data: { type: "column", status },
  });
  const { active, over } = useDndContext();
  const isDropTarget =
    active !== null && (isOver || over?.data.current?.status === status);

  return (
    <section
      ref={setNodeRef}
      className={cn(
        "flex max-h-[calc(100vh-12rem)] min-h-[240px] w-[min(85vw,320px)] shrink-0 snap-start flex-col rounded-2xl border bg-muted/40 p-3 transition-colors lg:w-auto lg:flex-1",
        isDropTarget && "border-primary/50 bg-primary/5 ring-2 ring-primary/20",
      )}
    >
      <header className="mb-3 flex items-center gap-2 px-1">
        <span className={`size-2.5 rounded-full ${statusDot[status]}`} />
        <h2 className="text-sm font-semibold">{title}</h2>
        <Badge
          variant="secondary"
          className="rounded-full px-2 text-xs text-muted-foreground"
        >
          {tasks.length}
        </Badge>
      </header>

      <SortableContext
        items={tasks.map((task) => task.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
          {tasks.length === 0 && !placeholder ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center">
              <p className="text-sm font-medium">No tasks yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add a task to get started.
              </p>
            </div>
          ) : (
            <>
              {tasks.map((task, index) => (
                <Fragment key={task.id}>
                  {placeholder && placeholder.index === index ? (
                    <TaskPlaceholder task={placeholder.task} />
                  ) : null}
                  <SortableTaskCard task={task} disabled={dragDisabled} />
                </Fragment>
              ))}
              {placeholder && placeholder.index >= tasks.length ? (
                <TaskPlaceholder task={placeholder.task} />
              ) : null}
            </>
          )}
        </div>
      </SortableContext>

      <Button
        variant="ghost"
        className="mt-3 w-full justify-start gap-2 border border-dashed text-muted-foreground hover:bg-background hover:text-foreground"
        onClick={() => onAddTask?.(status)}
      >
        <Plus className="size-4" />
        Add Task
      </Button>
    </section>
  );
}
