import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Task, TaskStatus } from "../types";
import { TaskCard } from "./task-card";

const statusDot: Record<TaskStatus, string> = {
  TODO: "bg-slate-400",
  IN_PROGRESS: "bg-amber-500",
  DONE: "bg-emerald-500",
};

type KanbanColumnProps = {
  title: string;
  status: TaskStatus;
  tasks: Task[];
  onDeleteTask?: (taskId: string) => void;
};

export function KanbanColumn({
  title,
  status,
  tasks,
  onDeleteTask,
}: KanbanColumnProps) {
  return (
    <section className="flex max-h-[calc(100vh-12rem)] w-[min(85vw,320px)] shrink-0 snap-start flex-col rounded-2xl border bg-muted/40 p-3 lg:w-auto lg:flex-1">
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

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
        {tasks.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center">
            <p className="text-sm font-medium">No tasks yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add a task to get started.
            </p>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard key={task.id} task={task} onDelete={onDeleteTask} />
          ))
        )}
      </div>

      <Button
        variant="ghost"
        className="mt-3 w-full justify-start gap-2 border border-dashed text-muted-foreground hover:bg-background hover:text-foreground"
      >
        <Plus className="size-4" />
        Add Task
      </Button>
    </section>
  );
}
