import type { ProjectColor } from "@/features/projects/constants";
import type { TaskPriority, TaskStatus } from "./constants";

export type Label = { id: string; name: string; color: ProjectColor };

/** Safe to pass to Client Components. People and labels are referenced by id. */
export type Task = {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** YYYY-MM-DD or null. */
  dueDate: string | null;
  position: number;
  /** Goes up on every change; used to detect edits made by someone else. */
  version: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  assigneeIds: string[];
  labelIds: string[];
};

/** A task with the project it belongs to, for lists that span projects. */
export type TaskWithProject = Task & { project: { id: string; name: string; color: ProjectColor } };

export type Comment = {
  id: string;
  authorId: string | null;
  body: string;
  createdAt: string;
  updatedAt: string;
};

export type TaskProgress = { total: number; done: number };
