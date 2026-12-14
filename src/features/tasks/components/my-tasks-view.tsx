"use client";

import { CircleCheck, ListTodo } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { workspaceHref } from "@/config/navigation";
import { ProjectIcon } from "@/features/projects/components/project-icon";
import type { Person } from "@/features/projects/types";
import { useToday } from "@/hooks/use-today";
import { cn } from "@/lib/utils";
import { priorityMeta } from "../constants";
import type { Label, TaskWithProject } from "../types";
import { TaskRow } from "./task-row";

type Bucket = { id: string; title: string; tone?: string; tasks: TaskWithProject[] };

function addDays(isoDate: string, days: number) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Open tasks by when they're due ("today" is the user's own date), most urgent first. */
function bucketByDueDate(tasks: TaskWithProject[], today: string | null): Bucket[] {
  const byPriority = (a: TaskWithProject, b: TaskWithProject) =>
    priorityMeta[a.priority].rank - priorityMeta[b.priority].rank;
  const weekEnd = today ? addDays(today, 7) : null;
  const buckets: Bucket[] = [
    { id: "overdue", title: "Overdue", tone: "text-danger", tasks: [] },
    { id: "today", title: "Today", tone: "text-warning", tasks: [] },
    { id: "week", title: "Next 7 days", tasks: [] },
    { id: "later", title: today ? "Later" : "Upcoming", tasks: [] },
    { id: "none", title: "No due date", tasks: [] },
  ];
  const [overdue, dueToday, week, later, none] = buckets;
  for (const task of tasks) {
    if (!task.dueDate) none.tasks.push(task);
    else if (!today) later.tasks.push(task);
    else if (task.dueDate < today) overdue.tasks.push(task);
    else if (task.dueDate === today) dueToday.tasks.push(task);
    else if (task.dueDate <= weekEnd!) week.tasks.push(task);
    else later.tasks.push(task);
  }
  // Dated buckets keep due-date order from the query; undated sort by priority.
  none.tasks.sort(byPriority);
  return buckets.filter((bucket) => bucket.tasks.length > 0);
}

export function MyTasksView({
  tasks,
  people,
  labels,
  workspaceSlug,
}: {
  tasks: TaskWithProject[];
  people: Person[];
  labels: Label[];
  workspaceSlug: string;
}) {
  const today = useToday();
  const [show, setShow] = useState<"open" | "done">("open");
  const peopleById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const labelsById = useMemo(() => new Map(labels.map((l) => [l.id, l])), [labels]);
  const open = tasks.filter((task) => task.status !== "done");
  const done = tasks
    .filter((task) => task.status === "done")
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));

  const buckets: Bucket[] =
    show === "open" ? bucketByDueDate(open, today) : [{ id: "done", title: "Completed", tasks: done }];

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Show" className="flex w-fit items-center gap-1 rounded-lg border bg-surface p-0.5">
        <ToggleButton pressed={show === "open"} onClick={() => setShow("open")} count={open.length}>
          Open
        </ToggleButton>
        <ToggleButton pressed={show === "done"} onClick={() => setShow("done")} count={done.length}>
          Done
        </ToggleButton>
      </div>

      {buckets.length === 0 || buckets.every((bucket) => bucket.tasks.length === 0) ? (
        <div className="rounded-lg border border-dashed">
          {show === "open" ? (
            <EmptyState
              icon={ListTodo}
              title={done.length > 0 ? "All caught up" : "Nothing assigned to you"}
              description={
                done.length > 0
                  ? "You have no open tasks. Nice work."
                  : "When someone assigns you a task, it shows up here."
              }
            />
          ) : (
            <EmptyState icon={CircleCheck} title="Nothing finished yet" description="Tasks you complete show up here." />
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border bg-surface">
          {buckets.map((bucket) => (
            <section key={bucket.id} aria-label={bucket.title} className="border-b last:border-b-0">
              <h2 className="flex items-center gap-2 bg-surface-raised/40 px-4 py-2 text-xs font-medium">
                <span className={bucket.tone}>{bucket.title}</span>
                <span className="text-subtle tabular-nums">{bucket.tasks.length}</span>
              </h2>
              <ul className="divide-y border-t">
                {bucket.tasks.map((task) => (
                  <li key={task.id}>
                    <TaskRow
                      task={task}
                      href={workspaceHref(workspaceSlug, `tasks/${task.id}`)}
                      people={peopleById}
                      labels={labelsById}
                      context={
                        <span className="hidden shrink-0 items-center gap-1.5 text-xs text-muted-foreground sm:flex">
                          <ProjectIcon name={task.project.name} color={task.project.color} size="sm" />
                          <span className="max-w-32 truncate">{task.project.name}</span>
                        </span>
                      }
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function ToggleButton({
  pressed,
  onClick,
  count,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  count: number;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
        pressed ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
      <span className="text-xs text-subtle tabular-nums">{count}</span>
    </button>
  );
}
