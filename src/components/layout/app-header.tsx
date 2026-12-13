import { Search } from "lucide-react";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { MobileNav } from "./mobile-nav";
import { NotificationsButton } from "./notifications-button";
import { ThemeMenu } from "./theme-menu";
import type { WorkspaceSummary } from "@/features/workspaces/types";
import { UserMenu, type UserMenuUser } from "./user-menu";

type AppHeaderProps = {
  workspace: string;
  workspaces: WorkspaceSummary[];
  user: UserMenuUser;
};

export function AppHeader({ workspace, workspaces, user }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-header shrink-0 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur-md md:px-5">
      <MobileNav workspace={workspace} workspaces={workspaces} />

      {/* Command menu + global search land in Phase 9b; the trigger is shown disabled until then. */}
      <button
        type="button"
        disabled
        title="Search is coming soon"
        className="flex h-8 w-full max-w-sm items-center gap-2 rounded-md border bg-surface px-2.5 text-[13px] text-subtle transition-colors disabled:cursor-not-allowed"
      >
        <Search className="size-3.5" />
        <span className="min-w-0 flex-1 truncate text-left">
          <span className="sm:hidden">Search…</span>
          <span className="hidden sm:inline">Search tasks, projects, people…</span>
        </span>
        <KbdGroup className="hidden sm:inline-flex">
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </button>

      <div className="ml-auto flex items-center gap-1">
        <NotificationsButton workspace={workspace} />
        <ThemeMenu />
        <div className="ml-1.5">
          <UserMenu workspace={workspace} user={user} />
        </div>
      </div>
    </header>
  );
}
