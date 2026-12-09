import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PanelProps = {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
};

/**
 * The basic content container. Flat surface + 1px border, no shadow — depth is
 * reserved for floating layers (menus, dialogs, drawers).
 */
export function Panel({
  title,
  description,
  actions,
  children,
  className,
  contentClassName,
}: PanelProps) {
  return (
    <section className={cn("flex flex-col rounded-lg border bg-surface", className)}>
      {title ? (
        <header className="flex min-h-11 items-center justify-between gap-3 border-b px-4 py-2.5">
          <div className="min-w-0">
            <h2 className="text-[13px] font-medium">{title}</h2>
            {description ? (
              <p className="text-xs text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {actions}
        </header>
      ) : null}
      <div className={cn("flex-1", contentClassName)}>{children}</div>
    </section>
  );
}
