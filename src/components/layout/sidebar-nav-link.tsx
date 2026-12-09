"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { workspaceHref, type NavItem } from "@/config/navigation";
import { useSidebar } from "@/lib/preferences/use-sidebar";
import { cn } from "@/lib/utils";

type SidebarNavLinkProps = {
  item: NavItem;
  workspace: string;
  /** In the mobile sheet the sidebar is never collapsed. */
  forceExpanded?: boolean;
  onNavigate?: () => void;
};

export function SidebarNavLink({
  item,
  workspace,
  forceExpanded,
  onNavigate,
}: SidebarNavLinkProps) {
  const pathname = usePathname();
  const { collapsed } = useSidebar();
  const href = workspaceHref(workspace, item.segment);
  const isActive = item.segment
    ? pathname === href || pathname.startsWith(`${href}/`)
    : pathname === href;
  const Icon = item.icon;
  const showTooltip = collapsed && !forceExpanded;

  return (
    <Tooltip open={showTooltip ? undefined : false}>
      <TooltipTrigger asChild>
        <Link
          href={href}
          onClick={onNavigate}
          aria-current={isActive ? "page" : undefined}
          className={cn(
            "group/nav flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] font-medium text-sidebar-foreground transition-colors duration-150",
            "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            "focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
            "aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground",
            !forceExpanded && "sidebar-collapsed:justify-center sidebar-collapsed:px-0",
          )}
        >
          <Icon
            className={cn(
              "size-4 shrink-0 text-subtle transition-colors group-hover/nav:text-sidebar-accent-foreground",
              isActive && "text-primary group-hover/nav:text-primary",
            )}
            strokeWidth={1.75}
          />
          <span
            className={cn(
              "truncate",
              !forceExpanded && "sidebar-collapsed:sr-only",
            )}
          >
            {item.title}
          </span>
        </Link>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>
        {item.title}
        {item.shortcut ? (
          <KbdGroup>
            <Kbd>G</Kbd>
            <Kbd>{item.shortcut}</Kbd>
          </KbdGroup>
        ) : null}
      </TooltipContent>
    </Tooltip>
  );
}
