import { mockTasks } from "../data/mock-tasks";
import type { TaskStatus } from "../types";
import { KanbanColumn } from "./kanban-column";

const columns: { status: TaskStatus; title: string }[] = [
  { status: "TODO", title: "To Do" },
  { status: "IN_PROGRESS", title: "In Progress" },
  { status: "DONE", title: "Done" },
];

export function KanbanBoard() {
  return (
    <div className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Board</h1>
        <p className="text-sm text-muted-foreground">
          A quick overview of what is in motion.
        </p>
      </div>

      <div className="flex min-h-0 flex-1 gap-4 overflow-x-auto pb-2">
        {columns.map((column) => (
          <KanbanColumn
            key={column.status}
            title={column.title}
            status={column.status}
            tasks={mockTasks
              .filter((task) => task.status === column.status)
              .sort((a, b) => a.position - b.position)}
          />
        ))}
      </div>
    </div>
  );
}
