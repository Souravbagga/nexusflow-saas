"use client";

import { CalendarDays } from "lucide-react";
import { useToday } from "@/hooks/use-today";
import { formatDate } from "@/lib/format/date";
import { cn } from "@/lib/utils";
import type { TaskStatus } from "../constants";

/**
 * "Due Jan 5", red when overdue and amber when due today. "Today" is the
 * user's own date, so the colour is decided in the browser.
 */
export function TaskDueDate({
  dueDate,
  status,
  showIcon = true,
  className,
}: {
  dueDate: string | null;
  status: TaskStatus;
  showIcon?: boolean;
  className?: string;
}) {
  const today = useToday();
  if (!dueDate) return null;
  const open = status !== "done";
  const overdue = open && today !== null && dueDate < today;
  const dueToday = open && today === dueDate;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs whitespace-nowrap",
        overdue ? "text-danger" : dueToday ? "text-warning" : "text-muted-foreground",
        className,
      )}
    >
      {showIcon ? <CalendarDays className="size-3.5" /> : null}
      {overdue ? "Overdue · " : ""}
      {dueToday ? "Today" : formatDate(dueDate, today ? Number(today.slice(0, 4)) : undefined)}
    </span>
  );
}
