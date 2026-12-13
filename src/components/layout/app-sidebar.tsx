"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Kbd } from "@/components/ui/kbd";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { primaryNav, workspaceNav } from "@/config/navigation";
import type { WorkspaceSummary } from "@/features/workspaces/types";
import { useSidebar, useSidebarShortcut } from "@/lib/preferences/use-sidebar";
import { cn } from "@/lib/utils";
import { SidebarNavLink } from "./sidebar-nav-link";
import { useNavigationShortcuts } from "./use-navigation-shortcuts";
import { WorkspaceSwitcher } from "./workspace-switcher";

type SidebarContentProps = {
  /** Slug of the current workspace. */
  workspace: string;
  workspaces: WorkspaceSummary[];
  forceExpanded?: boolean;
  onNavigate?: () => void;
};

/** Shared by the desktop sidebar and the mobile sheet. */
export function SidebarContent({
  workspace,
  workspaces,
  forceExpanded,
  onNavigate,
}: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-header shrink-0 items-center px-2.5">
        <WorkspaceSwitcher
          workspace={workspace}
          workspaces={workspaces}
          forceExpanded={forceExpanded}
        />
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <nav aria-label="Main" className="flex flex-col gap-5 px-2.5 py-3">
          <ul className="flex flex-col gap-0.5">
            {primaryNav.map((item) => (
              <li key={item.title}>
                <SidebarNavLink
                  item={item}
                  workspace={workspace}
                  forceExpanded={forceExpanded}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-1">
            <p
              className={cn(
                "px-2 text-[11px] font-medium tracking-wide text-subtle uppercase",
                !forceExpanded && "sidebar-collapsed:sr-only",
              )}
            >
              Workspace
            </p>
            <ul className="flex flex-col gap-0.5">
              {workspaceNav.map((item) => (
                <li key={item.title}>
                  <SidebarNavLink
                    item={item}
                    workspace={workspace}
                    forceExpanded={forceExpanded}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </ScrollArea>
    </div>
  );
}

function CollapseButton() {
  const { collapsed, toggle } = useSidebar();
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={toggle}
          aria-label={label}
          aria-expanded={!collapsed}
          className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-[13px] text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none sidebar-collapsed:justify-center sidebar-collapsed:px-0"
        >
          <Icon className="size-4 shrink-0 text-subtle" strokeWidth={1.75} />
          <span className="sidebar-collapsed:sr-only">Collapse</span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>
        {label}
        <Kbd>[</Kbd>
      </TooltipContent>
    </Tooltip>
  );
}

/** Fixed desktop sidebar. Width follows <html data-sidebar>, set before paint. */
export function AppSidebar({
  workspace,
  workspaces,
}: {
  workspace: string;
  workspaces: WorkspaceSummary[];
}) {
  useSidebarShortcut();
  useNavigationShortcuts(workspace);

  return (
    <aside
      className="fixed inset-y-0 left-0 z-30 hidden w-sidebar flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out-quart md:flex sidebar-collapsed:w-sidebar-collapsed"
    >
      <SidebarContent workspace={workspace} workspaces={workspaces} />
      <div className="shrink-0 border-t border-sidebar-border p-2.5">
        <CollapseButton />
      </div>
    </aside>
  );
}
