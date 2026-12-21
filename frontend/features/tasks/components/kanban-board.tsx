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
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTasks } from "../task.hooks";
import type { Task, TaskStatus } from "../types";
import { KanbanColumn } from "./kanban-column";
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

type KanbanBoardProps = {
  onAddTask?: (status: TaskStatus) => void;
};

function groupTasksByStatus(tasks: Task[]): Record<TaskStatus, Task[]> {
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
}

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

function moveTask(
  tasks: Task[],
  activeId: string,
  targetStatus: TaskStatus,
  targetIndex: number,
): Task[] {
  const activeTask = tasks.find((task) => task.id === activeId);
  if (!activeTask) {
    return tasks;
  }

  const grouped = groupTasksByStatus(tasks);
  const sourceStatus = activeTask.status;
  const sourceTasks = grouped[sourceStatus];
  const targetTasks = grouped[targetStatus];
  const sourceIndex = sourceTasks.findIndex((task) => task.id === activeId);

  if (sourceIndex === -1) {
    return tasks;
  }

  const [movedTask] = sourceTasks.splice(sourceIndex, 1);
  const insertIndex = Math.min(
    Math.max(targetIndex, 0),
    targetTasks.length,
  );
  targetTasks.splice(insertIndex, 0, { ...movedTask, status: targetStatus });

  const positions = new Map<
    string,
    { status: TaskStatus; position: number }
  >();

  for (const status of new Set([sourceStatus, targetStatus])) {
    grouped[status].forEach((task, index) => {
      positions.set(task.id, { status, position: index });
    });
  }

  return tasks.map((task) => {
    const next = positions.get(task.id);

    if (!next) {
      return task;
    }

    if (task.status === next.status && task.position === next.position) {
      return task;
    }

    return { ...task, status: next.status, position: next.position };
  });
}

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

    if (snapshot) {
      if (!overId) {
        setBoardTasks(snapshot);
      } else {
        const target = getDropTarget(snapshot, overId);

        if (target) {
          setBoardTasks((current) => {
            const next = moveTask(
              snapshot,
              activeId,
              target.status,
              target.index,
            );
            return boardsAreEqual(current, next) ? current : next;
          });
        } else {
          setBoardTasks(snapshot);
        }
      }
    }

    dragSnapshotRef.current = null;
    setCrossColumnPreview(null);
    setActiveTaskId(null);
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
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        measuring={measuringConfiguration}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="flex min-h-0 flex-1 gap-4 overflow-x-auto pb-2">
          {columns.map((column) => (
            <KanbanColumn
              key={column.status}
              title={column.title}
              status={column.status}
              tasks={tasksByStatus[column.status]}
              onAddTask={onAddTask}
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
            <div className="w-[min(85vw,296px)] rotate-2">
              <TaskCardView task={activeTask} className="shadow-xl" />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
