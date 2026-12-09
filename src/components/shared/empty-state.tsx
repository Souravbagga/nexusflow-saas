import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  action?: ReactNode;
  className?: string;
  /** Compact variant for use inside panels. */
  size?: "default" | "sm";
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  size = "default",
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        size === "default" ? "gap-3 px-6 py-16" : "gap-2 px-4 py-10",
        className,
      )}
    >
      <span
        className={cn(
          "grid place-items-center rounded-lg border bg-surface-raised text-subtle",
          size === "default" ? "size-10" : "size-8",
        )}
      >
        <Icon className={size === "default" ? "size-5" : "size-4"} strokeWidth={1.5} />
      </span>
      <div className="max-w-sm space-y-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-[13px] text-muted-foreground">{description}</p>
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
