"use client";

import { useDndContext, useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  Circle,
  CircleCheck,
  LoaderCircle,
  Plus,
  type LucideIcon,
} from "lucide-react";
import { Fragment } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus } from "../types";
import { SortableTaskCard } from "./task-card";

type StatusStyle = {
  icon: LucideIcon;
  iconClassName: string;
  accentClassName: string;
};

export const statusStyles: Record<TaskStatus, StatusStyle> = {
  TODO: {
    icon: Circle,
    iconClassName:
      "bg-slate-500/10 text-slate-600 dark:bg-slate-400/10 dark:text-slate-300",
    accentClassName: "border-t-slate-400/70",
  },
  IN_PROGRESS: {
    icon: LoaderCircle,
    iconClassName:
      "bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300",
    accentClassName: "border-t-amber-500/70",
  },
  DONE: {
    icon: CircleCheck,
    iconClassName:
      "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300",
    accentClassName: "border-t-emerald-500/70",
  },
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
    <div className="rounded-xl border border-dashed border-primary/40 bg-primary/5 p-3.5 text-sm font-medium text-muted-foreground">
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
  const style = statusStyles[status];
  const StatusIcon = style.icon;

  return (
    <section
      ref={setNodeRef}
      className={cn(
        "flex max-h-[calc(100vh-11rem)] min-h-[240px] w-[min(85vw,320px)] shrink-0 snap-start flex-col rounded-2xl border border-t-2 border-border/70 bg-muted/35 p-3 shadow-sm transition-colors duration-150 sm:w-[320px] lg:w-auto lg:flex-1",
        style.accentClassName,
        isDropTarget &&
          "border-primary/50 bg-primary/5 ring-2 ring-primary/20",
      )}
    >
      <header className="mb-3 flex items-center gap-2 px-1">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg",
            style.iconClassName,
          )}
        >
          <StatusIcon className="size-4" />
        </span>
        <h2 className="flex-1 truncate text-sm font-semibold tracking-tight">
          {title}
        </h2>
        <Badge
          variant="secondary"
          className="rounded-full border border-border/70 bg-background/70 px-2 text-xs text-muted-foreground"
        >
          {tasks.length}
        </Badge>
      </header>

      <SortableContext
        items={tasks.map((task) => task.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-0.5">
          {tasks.length === 0 && !placeholder ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 bg-background/40 px-4 py-8 text-center">
              <span
                className={cn(
                  "flex size-9 items-center justify-center rounded-full",
                  style.iconClassName,
                )}
              >
                <StatusIcon className="size-4" />
              </span>
              <div>
                <p className="text-sm font-medium">No tasks yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Add a task to get started.
                </p>
              </div>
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
        className="mt-3 h-9 w-full justify-start gap-2 rounded-lg border border-dashed border-border/80 bg-background/40 text-xs font-medium text-muted-foreground hover:border-primary/30 hover:bg-background hover:text-foreground"
        onClick={() => onAddTask?.(status)}
      >
        <Plus className="size-4" />
        Add Task
      </Button>
    </section>
  );
}
