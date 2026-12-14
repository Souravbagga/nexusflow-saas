import {
  Circle,
  CircleCheck,
  CircleDot,
  CircleEllipsis,
  Minus,
  OctagonAlert,
  SignalHigh,
  SignalLow,
  SignalMedium,
  type LucideIcon,
} from "lucide-react";
import type { Enums } from "@/lib/supabase/database.types";

export type TaskStatus = Enums<"task_status">;
export type TaskPriority = Enums<"task_priority">;

export const taskStatuses = ["todo", "in_progress", "in_review", "done"] as const satisfies readonly TaskStatus[];

export const statusMeta: Record<TaskStatus, { label: string; icon: LucideIcon; className: string }> = {
  todo: { label: "To do", icon: Circle, className: "text-status-todo" },
  in_progress: { label: "In progress", icon: CircleDot, className: "text-status-progress" },
  in_review: { label: "In review", icon: CircleEllipsis, className: "text-status-review" },
  done: { label: "Done", icon: CircleCheck, className: "text-status-done" },
};

/** Highest first, the order people scan in. */
export const taskPriorities = ["urgent", "high", "medium", "low", "none"] as const satisfies readonly TaskPriority[];

export const priorityMeta: Record<TaskPriority, { label: string; icon: LucideIcon; className: string; rank: number }> = {
  urgent: { label: "Urgent", icon: OctagonAlert, className: "text-danger", rank: 0 },
  high: { label: "High", icon: SignalHigh, className: "text-foreground", rank: 1 },
  medium: { label: "Medium", icon: SignalMedium, className: "text-muted-foreground", rank: 2 },
  low: { label: "Low", icon: SignalLow, className: "text-subtle", rank: 3 },
  none: { label: "No priority", icon: Minus, className: "text-subtle", rank: 4 },
};
