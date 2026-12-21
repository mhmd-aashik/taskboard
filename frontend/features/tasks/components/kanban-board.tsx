"use client";

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CircleX } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useReorderTask, useTasks } from "../task.hooks";
import { groupTasksByStatus, moveTask } from "../task.utils";
import type { Task, TaskStatus } from "../types";
import { KanbanColumn, statusStyles } from "./kanban-column";
import { TaskCardView } from "./task-card";

const columns: { status: TaskStatus; title: string }[] = [
  { status: "TODO", title: "To Do" },
  { status: "IN_PROGRESS", title: "In Progress" },
  { status: "DONE", title: "Done" },
];

const COLUMN_ID_PREFIX = "column-";

const pointerSensorOptions = {
  activationConstraint: { distance: 8 },
};

const keyboardSensorOptions = {
  coordinateGetter: sortableKeyboardCoordinates,
};

const measuringConfiguration = {
  droppable: {
    strategy: MeasuringStrategy.BeforeDragging,
  },
};

function getDropTarget(
  tasks: Task[],
  overId: string,
): { status: TaskStatus; index: number } | null {
  if (overId.startsWith(COLUMN_ID_PREFIX)) {
    const status = overId.slice(COLUMN_ID_PREFIX.length) as TaskStatus;
    const grouped = groupTasksByStatus(tasks);
    return { status, index: grouped[status].length };
  }

  const overTask = tasks.find((task) => task.id === overId);
  if (!overTask) {
    return null;
  }

  const grouped = groupTasksByStatus(tasks);
  const index = grouped[overTask.status].findIndex(
    (task) => task.id === overId,
  );

  if (index === -1) {
    return null;
  }

  return { status: overTask.status, index };
}

type KanbanBoardProps = {
  onAddTask?: (status: TaskStatus) => void;
};

function boardsAreEqual(a: Task[], b: Task[]): boolean {
  if (a === b) {
    return true;
  }

  if (a.length !== b.length) {
    return false;
  }

  const byId = new Map(a.map((task) => [task.id, task]));

  return b.every((task) => {
    const current = byId.get(task.id);
    return (
      current !== undefined &&
      current.status === task.status &&
      current.position === task.position
    );
  });
}

function BoardHeading() {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        Workspace
      </p>
      <h1 className="text-2xl font-semibold tracking-tight">Task board</h1>
      <p className="text-sm text-muted-foreground">
        Organize work, track progress, and keep things moving.
      </p>
    </div>
  );
}

function ColumnSkeleton({
  title,
  status,
}: {
  title: string;
  status: TaskStatus;
}) {
  const style = statusStyles[status];

  return (
    <section
      className={cn(
        "flex min-h-[240px] w-[min(85vw,320px)] shrink-0 flex-col rounded-2xl border border-t-2 border-border/70 bg-muted/35 p-3 shadow-sm sm:w-[320px] lg:w-auto lg:flex-1",
        style.accentClassName,
      )}
    >
      <div className="mb-3 flex items-center gap-2 px-1">
        <Skeleton className="size-8 rounded-lg" />
        <h2 className="flex-1 text-sm font-semibold tracking-tight">{title}</h2>
        <Skeleton className="h-5 w-7 rounded-full" />
      </div>
      <div className="flex flex-col gap-2.5">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="rounded-xl border border-border/70 bg-card/80 p-3.5"
          >
            <Skeleton className="h-3.5 w-3/4" />
            <Skeleton className="mt-2.5 h-3 w-full" />
            <Skeleton className="mt-1.5 h-3 w-5/6" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-3 h-9 w-full rounded-lg" />
    </section>
  );
}

export function KanbanBoard({ onAddTask }: KanbanBoardProps) {
  const { data, isLoading, isError, error, refetch } = useTasks();
  const reorderMutation = useReorderTask();
  const serverTasks = useMemo(() => data ?? [], [data]);
  const [boardTasks, setBoardTasks] = useState<Task[]>(serverTasks);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [crossColumnPreview, setCrossColumnPreview] = useState<{
    taskId: string;
    status: TaskStatus;
    position: number;
  } | null>(null);
  const dragSnapshotRef = useRef<Task[] | null>(null);

  useEffect(() => {
    setBoardTasks(serverTasks);
  }, [serverTasks]);

  const sensors = useSensors(
    useSensor(PointerSensor, pointerSensorOptions),
    useSensor(KeyboardSensor, keyboardSensorOptions),
  );

  const tasksByStatus = useMemo(
    () => groupTasksByStatus(boardTasks),
    [boardTasks],
  );

  const activeTask = useMemo(
    () => boardTasks.find((task) => task.id === activeTaskId) ?? null,
    [boardTasks, activeTaskId],
  );

  const previewDrop = useCallback((activeId: string, overId: string | null) => {
    const snapshot = dragSnapshotRef.current;
    if (!snapshot || !overId) {
      return;
    }

    const target = getDropTarget(snapshot, overId);
    if (!target) {
      return;
    }

    setBoardTasks((current) => {
      const next = moveTask(
        snapshot,
        activeId,
        target.status,
        target.index,
      );
      return boardsAreEqual(current, next) ? current : next;
    });
  }, []);

  function handleDragStart(event: DragStartEvent) {
    dragSnapshotRef.current = boardTasks;
    setCrossColumnPreview(null);
    setActiveTaskId(String(event.active.id));
  }

  function handleDragOver(event: DragOverEvent) {
    const snapshot = dragSnapshotRef.current;
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;

    if (!snapshot || !overId) {
      return;
    }

    const activeTask = snapshot.find((task) => task.id === activeId);
    const target = getDropTarget(snapshot, overId);

    if (!activeTask || !target) {
      return;
    }

    if (target.status === activeTask.status) {
      setCrossColumnPreview(null);
      previewDrop(activeId, overId);
      return;
    }

    setCrossColumnPreview((current) => {
      if (
        current &&
        current.taskId === activeId &&
        current.status === target.status &&
        current.position === target.index
      ) {
        return current;
      }

      return {
        taskId: activeId,
        status: target.status,
        position: target.index,
      };
    });

    setBoardTasks((current) =>
      boardsAreEqual(current, snapshot) ? current : snapshot,
    );
  }

  function handleDragEnd(event: DragEndEvent) {
    const snapshot = dragSnapshotRef.current;
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;

    dragSnapshotRef.current = null;
    setCrossColumnPreview(null);
    setActiveTaskId(null);

    if (!snapshot) {
      return;
    }

    if (!overId) {
      setBoardTasks(snapshot);
      return;
    }

    const target = getDropTarget(snapshot, overId);
    if (!target) {
      setBoardTasks(snapshot);
      return;
    }

    const nextTasks = moveTask(
      snapshot,
      activeId,
      target.status,
      target.index,
    );
    const previousTask = snapshot.find((task) => task.id === activeId);
    const nextTask = nextTasks.find((task) => task.id === activeId);

    if (!previousTask || !nextTask) {
      setBoardTasks(snapshot);
      return;
    }

    if (
      previousTask.status === nextTask.status &&
      previousTask.position === nextTask.position
    ) {
      setBoardTasks(snapshot);
      return;
    }

    if (reorderMutation.isPending) {
      setBoardTasks(snapshot);
      return;
    }

    setBoardTasks(nextTasks);
    reorderMutation.mutate({
      taskId: activeId,
      targetStatus: nextTask.status,
      targetPosition: nextTask.position,
    });
  }

  function handleDragCancel() {
    const snapshot = dragSnapshotRef.current;
    if (snapshot) {
      setBoardTasks(snapshot);
    }

    dragSnapshotRef.current = null;
    setCrossColumnPreview(null);
    setActiveTaskId(null);
  }

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <BoardHeading />
        <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto pb-1 sm:gap-4">
          {columns.map((column) => (
            <ColumnSkeleton
              key={column.status}
              status={column.status}
              title={column.title}
            />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <BoardHeading />
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-12 text-center">
          <div className="flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <CircleX className="size-5" />
          </div>
          <p className="mt-3 text-sm font-medium">Could not load tasks</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {error.message}
          </p>
          <Button
            variant="outline"
            size="sm"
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
    <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
      <BoardHeading />
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        measuring={measuringConfiguration}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto pb-1 sm:gap-4">
          {columns.map((column) => (
            <KanbanColumn
              key={column.status}
              title={column.title}
              status={column.status}
              tasks={tasksByStatus[column.status]}
              onAddTask={onAddTask}
              dragDisabled={reorderMutation.isPending}
              placeholder={
                crossColumnPreview &&
                activeTask &&
                crossColumnPreview.taskId === activeTask.id &&
                crossColumnPreview.status === column.status
                  ? {
                      task: activeTask,
                      index: crossColumnPreview.position,
                    }
                  : null
              }
            />
          ))}
        </div>

        <DragOverlay>
          {activeTask ? (
            <div className="w-[min(85vw,296px)] cursor-grabbing rotate-2">
              <TaskCardView
                task={activeTask}
                className="shadow-2xl ring-2 ring-primary/20"
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
