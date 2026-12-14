"use client";

import { ChevronRight, ListTodo } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel } from "@/components/shared/panel";
import { workspaceHref } from "@/config/navigation";
import type { Person } from "@/features/projects/types";
import { cn } from "@/lib/utils";
import { statusMeta, taskStatuses, type TaskStatus } from "../constants";
import type { Label, Task } from "../types";
import { TaskStatusIcon } from "./task-icons";
import { TaskRow } from "./task-row";

/**
 * A project's tasks grouped by status. "Done" starts collapsed so open work
 * stays in view.
 */
export function ProjectTasksPanel({
  tasks,
  people,
  labels,
  workspaceSlug,
  addTaskAction,
}: {
  tasks: Task[];
  people: Person[];
  labels: Label[];
  workspaceSlug: string;
  /** "Add task" button, or null when the viewer can't add tasks. */
  addTaskAction: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState<Set<TaskStatus>>(() => new Set(["done"]));
  const peopleById = useMemo(() => new Map(people.map((person) => [person.id, person])), [people]);
  const labelsById = useMemo(() => new Map(labels.map((label) => [label.id, label])), [labels]);
  const groups = taskStatuses
    .map((status) => ({ status, tasks: tasks.filter((task) => task.status === status) }))
    .filter((group) => group.tasks.length > 0);
  const done = tasks.filter((task) => task.status === "done").length;

  function toggle(status: TaskStatus) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  }

  return (
    <Panel
      title="Tasks"
      description={tasks.length === 0 ? "No tasks yet" : `${done} of ${tasks.length} done`}
      actions={addTaskAction}
    >
      {tasks.length === 0 ? (
        <EmptyState
          size="sm"
          icon={ListTodo}
          title="No tasks yet"
          description={
            addTaskAction
              ? "Break the project into tasks, assign them and set due dates."
              : "Tasks added by the project lead will show up here."
          }
        />
      ) : (
        <div className="divide-y">
          {groups.map((group) => {
            const isCollapsed = collapsed.has(group.status);
            return (
              <section key={group.status} aria-label={statusMeta[group.status].label}>
                <button
                  type="button"
                  onClick={() => toggle(group.status)}
                  aria-expanded={!isCollapsed}
                  className="flex w-full items-center gap-2 bg-surface-raised/40 px-4 py-2 text-left text-xs font-medium outline-none hover:bg-accent/40 focus-visible:bg-accent/40"
                >
                  <ChevronRight
                    className={cn("size-3.5 text-subtle transition-transform", !isCollapsed && "rotate-90")}
                  />
                  <TaskStatusIcon status={group.status} className="size-3.5" />
                  {statusMeta[group.status].label}
                  <span className="text-subtle tabular-nums">{group.tasks.length}</span>
                </button>
                {isCollapsed ? null : (
                  <ul className="divide-y">
                    {group.tasks.map((task) => (
                      <li key={task.id}>
                        <TaskRow
                          task={task}
                          href={workspaceHref(workspaceSlug, `tasks/${task.id}`)}
                          people={peopleById}
                          labels={labelsById}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
