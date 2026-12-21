import type { Task, TaskStatus } from "./types";

export function groupTasksByStatus(
  tasks: Task[],
): Record<TaskStatus, Task[]> {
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

export function moveTask(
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
