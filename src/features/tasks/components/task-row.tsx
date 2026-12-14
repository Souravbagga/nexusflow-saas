import Link from "next/link";
import { AvatarStack } from "@/components/shared/person-avatar";
import type { Person } from "@/features/projects/types";
import { cn } from "@/lib/utils";
import type { Label, Task } from "../types";
import { LabelChip } from "./label-chip";
import { TaskDueDate } from "./task-due-date";
import { TaskPriorityIcon, TaskStatusIcon } from "./task-icons";

/** One task in a list. The whole row links to the task page. */
export function TaskRow({
  task,
  href,
  people,
  labels,
  context,
}: {
  task: Task;
  href: string;
  /** Lookup for assignees. */
  people: Map<string, Person>;
  labels: Map<string, Label>;
  /** Optional leading context, e.g. the project name in My tasks. */
  context?: React.ReactNode;
}) {
  const assignees = task.assigneeIds.map((id) => people.get(id)).filter((p): p is Person => Boolean(p));
  const taskLabels = task.labelIds.map((id) => labels.get(id)).filter((l): l is Label => Boolean(l));
  const done = task.status === "done";

  return (
    <Link
      href={href}
      className="flex min-h-11 items-center gap-3 px-4 py-2 text-[13px] outline-none transition-colors hover:bg-accent/40 focus-visible:bg-accent/40"
    >
      <TaskPriorityIcon priority={task.priority} />
      <TaskStatusIcon status={task.status} />
      <span className="flex min-w-0 flex-1 items-center gap-2">
        {context}
        <span className={cn("truncate", done && "text-muted-foreground line-through decoration-subtle")}>
          {task.title}
        </span>
      </span>
      {taskLabels.length > 0 ? (
        <span className="hidden shrink-0 items-center gap-1 md:flex">
          {taskLabels.slice(0, 2).map((label) => (
            <LabelChip key={label.id} label={label} />
          ))}
          {taskLabels.length > 2 ? <span className="text-xs text-subtle">+{taskLabels.length - 2}</span> : null}
        </span>
      ) : null}
      <TaskDueDate dueDate={task.dueDate} status={task.status} className="hidden w-28 justify-end sm:inline-flex" />
      <span className="flex w-14 shrink-0 justify-end">
        {assignees.length > 0 ? <AvatarStack people={assignees} max={2} /> : null}
      </span>
    </Link>
  );
}
