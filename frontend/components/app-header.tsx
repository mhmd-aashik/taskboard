import { LayoutDashboard, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

type AppHeaderProps = {
  onAddTask?: () => void;
};

export function AppHeader({ onAddTask }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
      <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <LayoutDashboard className="size-4" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-none tracking-tight">
              FlowBoard
            </p>
            <p className="mt-1 text-xs text-muted-foreground">My task board</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" className="gap-1.5" onClick={onAddTask}>
            <Plus className="size-4" />
            Add Task
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
