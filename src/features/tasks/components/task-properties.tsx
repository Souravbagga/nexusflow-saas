"use client";

import { Tag, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProjectIcon } from "@/features/projects/components/project-icon";
import { MemberPicker } from "@/features/projects/components/member-picker";
import type { ProjectColor } from "@/features/projects/constants";
import type { Person } from "@/features/projects/types";
import { useActionToast } from "@/hooks/use-action-toast";
import { formatDate } from "@/lib/format/date";
import { displayName } from "@/lib/format/display-name";
import { deleteTask, setTaskAssignees, setTaskLabels, updateTask } from "../actions";
import { priorityMeta, statusMeta, taskPriorities, taskStatuses, type TaskPriority, type TaskStatus } from "../constants";
import type { Label, Task } from "../types";
import { LabelChip } from "./label-chip";
import { LabelPicker } from "./label-picker";
import { TaskDueDate } from "./task-due-date";
import { TaskPriorityIcon, TaskStatusIcon } from "./task-icons";

type TaskPropertiesProps = {
  task: Task;
  project: { name: string; color: ProjectColor; href: string };
  /** Project members, who can be assigned. */
  members: Person[];
  labels: Label[];
  creator: Person | null;
  canManage: boolean;
  canChangeStatus: boolean;
  /** Set when the user may create new labels. */
  labelWorkspaceId?: string;
};

/**
 * The task's properties, each saved as soon as it changes. Local state shows
 * the change immediately; a failed save puts the old value back.
 */
export function TaskProperties({
  task,
  project,
  members,
  labels: initialLabels,
  creator,
  canManage,
  canChangeStatus,
  labelWorkspaceId,
}: TaskPropertiesProps) {
  const { isPending, run } = useActionToast();
  const [status, setStatus] = useState(task.status);
  const [priority, setPriority] = useState(task.priority);
  const [dueDate, setDueDate] = useState(task.dueDate ?? "");
  const [assigneeIds, setAssigneeIds] = useState(task.assigneeIds);
  const [labelIds, setLabelIds] = useState(task.labelIds);
  const [labels, setLabels] = useState(initialLabels);

  function save<T>(next: T, previous: T, set: (value: T) => void, action: () => ReturnType<typeof updateTask>) {
    set(next);
    run(async () => {
      const result = await action();
      if (result && !result.ok) set(previous);
      return result;
    });
  }

  const assignees = members.filter((member) => assigneeIds.includes(member.id));
  const taskLabels = labels.filter((label) => labelIds.includes(label.id));

  return (
    <div className="flex flex-col">
      <dl className="divide-y text-[13px]">
        <Row label="Status">
          <Select
            value={status}
            disabled={!canChangeStatus}
            onValueChange={(value) =>
              save(value as TaskStatus, status, setStatus, () => updateTask(task.id, { status: value }))
            }
          >
            <SelectTrigger size="sm" className="w-40" aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {taskStatuses.map((value) => (
                <SelectItem key={value} value={value}>
                  <TaskStatusIcon status={value} />
                  {statusMeta[value].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Row>

        <Row label="Priority">
          <Select
            value={priority}
            disabled={!canManage}
            onValueChange={(value) =>
              save(value as TaskPriority, priority, setPriority, () => updateTask(task.id, { priority: value }))
            }
          >
            <SelectTrigger size="sm" className="w-40" aria-label="Priority">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {taskPriorities.map((value) => (
                <SelectItem key={value} value={value}>
                  <TaskPriorityIcon priority={value} />
                  {priorityMeta[value].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Row>

        <Row label="Due date" align="start">
          {canManage ? (
            <div className="flex w-48 flex-col items-end gap-1">
              <div className="flex w-full items-center gap-1">
                <Input
                  type="date"
                  aria-label="Due date"
                  value={dueDate}
                  className="h-8"
                  onChange={(event) => {
                    const value = event.target.value;
                    // Ignore half-typed dates; save complete ones (or a cleared field).
                    if (value !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
                    save(value, dueDate, setDueDate, () => updateTask(task.id, { dueDate: value }));
                  }}
                />
                {dueDate ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Clear due date"
                    onClick={() => save("", dueDate, setDueDate, () => updateTask(task.id, { dueDate: "" }))}
                  >
                    <X className="size-3.5" />
                  </Button>
                ) : null}
              </div>
              <TaskDueDate dueDate={dueDate || null} status={status} showIcon={false} />
            </div>
          ) : dueDate ? (
            <TaskDueDate dueDate={dueDate} status={status} />
          ) : (
            <span className="text-subtle">No due date</span>
          )}
        </Row>

        <Row label="Assignees" align="start">
          {canManage ? (
            <div className="w-full max-w-56">
              <MemberPicker
                people={members}
                value={assigneeIds}
                disabled={isPending}
                placeholder="Assign"
                emptyLabel="No project members"
                onChange={(next) =>
                  save(next, assigneeIds, setAssigneeIds, () => setTaskAssignees(task.id, next))
                }
              />
            </div>
          ) : assignees.length > 0 ? (
            <span className="flex flex-col items-end gap-1">
              {assignees.map((person) => (
                <span key={person.id}>{displayName(person)}</span>
              ))}
            </span>
          ) : (
            <span className="text-subtle">Unassigned</span>
          )}
        </Row>

        <Row label="Labels" align="start">
          {canManage ? (
            <LabelPicker
              labels={labels}
              value={labelIds}
              onChange={(next) => save(next, labelIds, setLabelIds, () => setTaskLabels(task.id, next))}
              createInWorkspaceId={labelWorkspaceId}
              onLabelCreated={(label) => setLabels((current) => [...current, label])}
            >
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-auto min-h-8 max-w-56 flex-wrap justify-end px-2 py-1"
              >
                {taskLabels.length === 0 ? (
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Tag className="size-3.5" />
                    Add labels
                  </span>
                ) : (
                  taskLabels.map((label) => <LabelChip key={label.id} label={label} />)
                )}
              </Button>
            </LabelPicker>
          ) : taskLabels.length > 0 ? (
            <span className="flex flex-wrap justify-end gap-1">
              {taskLabels.map((label) => (
                <LabelChip key={label.id} label={label} />
              ))}
            </span>
          ) : (
            <span className="text-subtle">None</span>
          )}
        </Row>

        <Row label="Project">
          <Link href={project.href} className="flex min-w-0 items-center gap-2 hover:underline">
            <ProjectIcon name={project.name} color={project.color} size="sm" />
            <span className="truncate">{project.name}</span>
          </Link>
        </Row>

        <Row label="Created">
          <span className="text-muted-foreground">
            {formatDate(task.createdAt.slice(0, 10))}
            {creator ? ` by ${displayName(creator)}` : ""}
          </span>
        </Row>
      </dl>

      {canManage ? (
        <div className="border-t px-4 py-3">
          <DeleteTaskButton taskId={task.id} title={task.title} />
        </div>
      ) : !canChangeStatus ? (
        <p className="border-t px-4 py-3 text-xs text-muted-foreground">
          Only the project lead and assignees can change this task.
        </p>
      ) : null}
    </div>
  );
}

function Row({ label, children, align = "center" }: { label: string; children: ReactNode; align?: "center" | "start" }) {
  return (
    <div
      className={`flex min-h-12 justify-between gap-4 px-4 py-2 ${align === "center" ? "items-center" : "items-start"}`}
    >
      <dt className={`shrink-0 text-muted-foreground ${align === "start" ? "pt-1.5" : ""}`}>{label}</dt>
      <dd className="flex min-w-0 justify-end text-right">{children}</dd>
    </div>
  );
}

function DeleteTaskButton({ taskId, title }: { taskId: string; title: string }) {
  const { isPending, run } = useActionToast();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-danger hover:bg-danger/10 hover:text-danger">
          <Trash2 />
          Delete task
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{title}”?</AlertDialogTitle>
          <AlertDialogDescription>
            The task and its comments are deleted for everyone. This can’t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={(event) => {
              event.preventDefault();
              run(() => deleteTask(taskId));
            }}
          >
            {isPending ? "Deleting…" : "Delete task"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
