import { AppHeader } from "@/components/app-header";
import { KanbanBoard } from "@/features/tasks/components/kanban-board";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppHeader />
      <main className="flex flex-1 flex-col overflow-hidden">
        <KanbanBoard />
      </main>
    </div>
  );
}
