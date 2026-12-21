"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Ellipsis, GripVertical, Pencil, Trash2 } from "lucide-react";
import { memo, useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useDeleteTask } from "../task.hooks";
import type { Task } from "../types";
import { TaskDialog } from "./task-dialog";

type TaskCardViewProps = {
  task: Task;
  actions?: ReactNode;
  className?: string;
  dragging?: boolean;
};

export function TaskCardView({
  task,
  actions,
  className,
  dragging = false,
}: TaskCardViewProps) {
  return (
    <article
      className={cn(
        "rounded-xl border border-border/70 bg-card p-3.5 text-card-foreground shadow-sm transition-[border-color,box-shadow,background-color] duration-150 hover:border-primary/25 hover:shadow-md",
        dragging &&
          "border-dashed border-primary/35 bg-muted/35 shadow-none",
        className,
      )}
    >
      <div className="flex items-start gap-2">
        <GripVertical
          aria-hidden="true"
          className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/45 opacity-0 transition-opacity group-hover:opacity-100"
        />
        <h3 className="line-clamp-2 min-w-0 flex-1 text-sm font-medium leading-snug">
          {task.title}
        </h3>
        {actions}
      </div>
      {task.description ? (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
          {task.description}
        </p>
      ) : null}
    </article>
  );
}

type TaskCardProps = {
  task: Task;
  dragging?: boolean;
};

function TaskCardComponent({ task, dragging = false }: TaskCardProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const deleteTask = useDeleteTask();

  return (
    <>
      <TaskCardView
        task={task}
        dragging={dragging}
        actions={
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="-mr-1 -mt-1 shrink-0 text-muted-foreground opacity-100 transition-opacity hover:bg-background/70 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  aria-label={`Actions for ${task.title}`}
                />
              }
            >
              <Ellipsis className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
                <Pencil className="size-4" />
                Edit task
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="size-4" />
                Delete task
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />

      <TaskDialog open={editOpen} onOpenChange={setEditOpen} task={task} />

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(nextOpen) => {
          if (!deleteTask.isPending) {
            setDeleteOpen(nextOpen);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete task?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &ldquo;{task.title}&rdquo;. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteTask.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteTask.isPending}
              onClick={() => {
                deleteTask.mutate(task.id, {
                  onSuccess: () => setDeleteOpen(false),
                });
              }}
            >
              {deleteTask.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export const TaskCard = memo(TaskCardComponent);

export function SortableTaskCard({
  task,
  disabled = false,
}: TaskCardProps & { disabled?: boolean }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: { type: "task", status: task.status },
    disabled,
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        touchAction: "none",
      }}
      className={cn(
        "group cursor-grab touch-none rounded-xl active:cursor-grabbing",
        isDragging && "opacity-40",
      )}
      {...attributes}
      {...listeners}
    >
      <TaskCard task={task} dragging={isDragging} />
    </div>
  );
}
