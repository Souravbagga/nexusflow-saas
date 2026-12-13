"use client";

import Link from "next/link";
import { LoaderCircle, LogOut, Settings, User } from "lucide-react";
import { useTransition } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { workspaceHref } from "@/config/navigation";
import { signOut } from "@/features/auth/actions";
import { initials } from "@/lib/format/initials";

/** Only what the menu displays: never the raw session or token. */
export type UserMenuUser = { name: string | null; email: string };

export function UserMenu({ workspace, user }: { workspace: string; user: UserMenuUser }) {
  const [isSigningOut, startSignOut] = useTransition();
  const displayName = user.name ?? user.email;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account menu for ${displayName}`}
        className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Avatar className="size-7">
          <AvatarFallback className="bg-primary/15 text-[11px] font-medium text-primary">
            {initials(displayName)}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="w-60">
        <DropdownMenuLabel className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-[13px] font-medium">{displayName}</span>
          {user.name ? (
            <span className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={workspaceHref(workspace, "settings/profile")}>
            <User />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={workspaceHref(workspace, "settings")}>
            <Settings />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={isSigningOut}
          onSelect={(event) => {
            // Keep the menu open so the pending state is visible until the redirect.
            event.preventDefault();
            startSignOut(() => signOut());
          }}
        >
          {isSigningOut ? <LoaderCircle className="animate-spin" /> : <LogOut />}
          {isSigningOut ? "Signing out…" : "Log out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
