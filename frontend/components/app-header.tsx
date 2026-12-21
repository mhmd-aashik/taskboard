import { LayoutDashboard, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

type AppHeaderProps = {
  onAddTask?: () => void;
};

export function AppHeader({ onAddTask }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/65">
      <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/75 text-primary-foreground shadow-sm shadow-primary/20">
            <LayoutDashboard className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold leading-none tracking-tight">
              FlowBoard
            </p>
            <p className="mt-1 text-xs text-muted-foreground">My task board</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            className="h-9 gap-1.5 px-3 shadow-sm"
            onClick={onAddTask}
          >
            <Plus className="size-4" />
            <span className="hidden sm:inline">Add Task</span>
            <span className="sm:hidden">Add</span>
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
