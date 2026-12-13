"use client";

import Link from "next/link";
import { Check, ChevronsUpDown, LoaderCircle, Plus, Settings } from "lucide-react";
import { useTransition } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { workspaceHref } from "@/config/navigation";
import { switchWorkspace } from "@/features/workspaces/actions";
import { roleLabels } from "@/features/workspaces/roles";
import type { WorkspaceSummary } from "@/features/workspaces/types";
import { authRoutes } from "@/lib/auth/routes";
import { cn } from "@/lib/utils";

type WorkspaceSwitcherProps = {
  /** Slug of the workspace in the URL. */
  workspace: string;
  workspaces: WorkspaceSummary[];
  forceExpanded?: boolean;
};

export function WorkspaceSwitcher({ workspace, workspaces, forceExpanded }: WorkspaceSwitcherProps) {
  const [isSwitching, startSwitch] = useTransition();
  const current = workspaces.find((item) => item.slug === workspace);
  const name = current?.name ?? "Workspace";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex h-9 w-full items-center gap-2 rounded-md px-1.5 text-left transition-colors outline-none",
          "hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring data-[state=open]:bg-sidebar-accent",
          !forceExpanded && "sidebar-collapsed:justify-center sidebar-collapsed:px-0",
        )}
      >
        <WorkspaceAvatar name={name} />
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-[13px] font-semibold text-sidebar-accent-foreground",
            !forceExpanded && "sidebar-collapsed:hidden",
          )}
        >
          {name}
        </span>
        {isSwitching ? (
          <LoaderCircle
            className={cn(
              "size-3.5 shrink-0 animate-spin text-subtle",
              !forceExpanded && "sidebar-collapsed:hidden",
            )}
          />
        ) : (
          <ChevronsUpDown
            className={cn(
              "size-3.5 shrink-0 text-subtle",
              !forceExpanded && "sidebar-collapsed:hidden",
            )}
          />
        )}
        <span className="sr-only">Switch workspace</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={6} className="w-64">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Workspaces
        </DropdownMenuLabel>
        {workspaces.map((item) => {
          const isCurrent = item.slug === workspace;
          return (
            <DropdownMenuItem
              key={item.id}
              disabled={isSwitching}
              onSelect={() => {
                if (!isCurrent) startSwitch(() => switchWorkspace(item.id));
              }}
            >
              <WorkspaceAvatar name={item.name} size="sm" />
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              {isCurrent ? (
                <Check className="text-primary" aria-label="Current workspace" />
              ) : (
                <span className="text-[11px] text-subtle">{roleLabels[item.role]}</span>
              )}
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={workspaceHref(workspace, "settings/workspace")}>
            <Settings />
            Workspace settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={authRoutes.onboarding}>
            <Plus />
            Create workspace
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function WorkspaceAvatar({
  name,
  size = "md",
}: {
  name: string;
  size?: "sm" | "md";
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-md bg-primary font-semibold text-primary-foreground",
        size === "md" ? "size-6 text-xs" : "size-5 text-[10px]",
      )}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
