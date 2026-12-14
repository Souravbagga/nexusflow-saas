import { cn } from "@/lib/utils";
import { priorityMeta, statusMeta, type TaskPriority, type TaskStatus } from "../constants";

export function TaskStatusIcon({ status, className }: { status: TaskStatus; className?: string }) {
  const { icon: Icon, className: tone, label } = statusMeta[status];
  return <Icon role="img" aria-label={label} className={cn("size-4 shrink-0", tone, className)} strokeWidth={2} />;
}

export function TaskPriorityIcon({ priority, className }: { priority: TaskPriority; className?: string }) {
  const { icon: Icon, className: tone, label } = priorityMeta[priority];
  return <Icon role="img" aria-label={label} className={cn("size-4 shrink-0", tone, className)} strokeWidth={2} />;
}
