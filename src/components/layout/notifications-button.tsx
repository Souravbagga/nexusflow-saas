"use client";

import Link from "next/link";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { workspaceHref } from "@/config/navigation";

/** Bell + popover. Phase 8 feeds it real notifications and an unread count. */
export function NotificationsButton({ workspace }: { workspace: string }) {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Notifications">
              <Bell />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>Notifications</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" sideOffset={6} className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2.5">
          <span className="text-[13px] font-medium">Notifications</span>
          <Link
            href={workspaceHref(workspace, "notifications")}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            View all
          </Link>
        </div>
        <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
          <BellOff className="size-5 text-subtle" strokeWidth={1.5} />
          <p className="text-[13px] font-medium">You&apos;re all caught up</p>
          <p className="text-xs text-muted-foreground">
            Assignments, comments and deadline reminders will appear here.
          </p>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
