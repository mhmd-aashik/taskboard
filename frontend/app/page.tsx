"use client";

import { useState } from "react";
import { AppHeader } from "@/components/app-header";
import { KanbanBoard } from "@/features/tasks/components/kanban-board";
import { TaskDialog } from "@/features/tasks/components/task-dialog";
import type { TaskStatus } from "@/features/tasks/types";

export default function HomePage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>("TODO");

  function openCreateDialog(status: TaskStatus = "TODO") {
    setDefaultStatus(status);
    setCreateOpen(true);
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppHeader onAddTask={() => openCreateDialog("TODO")} />
      <main className="flex flex-1 flex-col overflow-hidden">
        <KanbanBoard onAddTask={openCreateDialog} />
      </main>
      <TaskDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        defaultStatus={defaultStatus}
      />
    </div>
  );
}
