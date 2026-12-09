"use client";

import Link from "next/link";
import { Check, ChevronsUpDown, Plus, Settings } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { workspaceHref } from "@/config/navigation";
import { cn } from "@/lib/utils";

type WorkspaceSwitcherProps = {
  /** Workspace slug from the URL. Real names and the workspace list arrive in Phase 3. */
  workspace: string;
  forceExpanded?: boolean;
};

function displayName(slug: string) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join(" ");
}

export function WorkspaceSwitcher({ workspace, forceExpanded }: WorkspaceSwitcherProps) {
  const name = displayName(workspace) || "Workspace";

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
        <ChevronsUpDown
          className={cn(
            "size-3.5 shrink-0 text-subtle",
            !forceExpanded && "sidebar-collapsed:hidden",
          )}
        />
        <span className="sr-only">Switch workspace</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={6} className="w-60">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Workspaces
        </DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link href={workspaceHref(workspace)}>
            <WorkspaceAvatar name={name} size="sm" />
            <span className="flex-1 truncate">{name}</span>
            <Check className="text-primary" />
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={workspaceHref(workspace, "settings/workspace")}>
            <Settings />
            Workspace settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem disabled>
          <Plus />
          Create workspace
          <span className="ml-auto text-[11px] text-subtle">Phase 3</span>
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
