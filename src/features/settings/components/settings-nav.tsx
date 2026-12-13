"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { workspaceHref } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { settingsNav } from "../navigation";

/**
 * Settings sub-navigation. A vertical list beside the content on desktop;
 * a horizontally scrolling row of tabs on small screens.
 */
export function SettingsNav() {
  const pathname = usePathname();
  const { workspace } = useParams<{ workspace: string }>();

  return (
    <nav aria-label="Settings" className="md:w-52 md:shrink-0">
      <div className="-mx-4 flex gap-6 overflow-x-auto border-b px-4 md:mx-0 md:flex-col md:gap-5 md:overflow-visible md:border-0 md:px-0">
        {settingsNav.map((group) => (
          <div key={group.label} className="flex shrink-0 gap-1 md:flex-col md:gap-0.5">
            <p className="hidden px-2 pb-1 text-[11px] font-medium tracking-wide text-subtle uppercase md:block">
              {group.label}
            </p>
            {group.items.map(({ title, segment, icon: Icon, comingSoon }) => {
              const href = workspaceHref(workspace, `settings/${segment}`);
              const isActive = pathname === href;
              const itemClass = cn(
                "group flex h-9 shrink-0 items-center gap-2.5 px-2 text-[13px] font-medium whitespace-nowrap transition-colors md:h-8 md:rounded-md",
                // Mobile: underline tabs. Desktop: filled list items.
                "border-b-2 border-transparent md:border-b-0",
              );

              if (comingSoon) {
                return (
                  <span
                    key={segment}
                    aria-disabled="true"
                    className={cn(itemClass, "cursor-default text-subtle")}
                  >
                    <Icon className="hidden size-4 md:block" strokeWidth={1.75} />
                    {title}
                    <span className="ml-auto rounded-sm border px-1 text-[10px] leading-4 font-normal text-subtle">
                      Soon
                    </span>
                  </span>
                );
              }

              return (
                <Link
                  key={segment}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    itemClass,
                    "text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:hover:bg-accent",
                    "aria-[current=page]:border-primary aria-[current=page]:text-foreground md:aria-[current=page]:bg-accent",
                  )}
                >
                  <Icon
                    className={cn(
                      "hidden size-4 text-subtle transition-colors group-hover:text-foreground md:block",
                      isActive && "text-primary group-hover:text-primary",
                    )}
                    strokeWidth={1.75}
                  />
                  {title}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    </nav>
  );
}
