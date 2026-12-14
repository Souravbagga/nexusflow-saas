"use client";

import { CalendarClock, CircleAlert } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { workspaceHref } from "@/config/navigation";
import { ProjectIcon } from "@/features/projects/components/project-icon";
import { TaskDueDate } from "@/features/tasks/components/task-due-date";
import type { TaskWithProject } from "@/features/tasks/types";
import { useToday } from "@/hooks/use-today";
import { StatTile } from "./stat-tile";

/*
 * "Overdue" and "next 14 days" depend on the user's own date, so they are
 * worked out in the browser. Before that, the tile shows "—".
 */

function addDays(isoDate: string, days: number) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function OverdueTile({ dueDates }: { dueDates: string[] }) {
  const today = useToday();
  const overdue = today === null ? null : dueDates.filter((date) => date < today).length;
  return <StatTile label="Overdue" value={overdue} icon={CircleAlert} tone="danger" />;
}

export function UpcomingDeadlines({ tasks, workspaceSlug }: { tasks: TaskWithProject[]; workspaceSlug: string }) {
  const today = useToday();
  if (today === null) return <div className="h-40" aria-busy="true" />;

  const horizon = addDays(today, 14);
  const soon = tasks.filter((task) => task.dueDate! >= today && task.dueDate! <= horizon).slice(0, 7);

  if (soon.length === 0) {
    return (
      <EmptyState
        size="sm"
        icon={CalendarClock}
        title="Nothing due soon"
        description="Open tasks due in the next two weeks are listed here."
      />
    );
  }

  return (
    <ul className="divide-y">
      {soon.map((task) => (
        <li key={task.id}>
          <Link
            href={workspaceHref(workspaceSlug, `tasks/${task.id}`)}
            className="flex items-center gap-3 px-4 py-2.5 text-[13px] transition-colors hover:bg-accent/40"
          >
            <ProjectIcon name={task.project.name} color={task.project.color} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate">{task.title}</span>
              <span className="block truncate text-xs text-subtle">{task.project.name}</span>
            </span>
            <TaskDueDate dueDate={task.dueDate} status={task.status} showIcon={false} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
