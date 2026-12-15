import "server-only";
import { cache } from "react";
import { z } from "zod";
import { asProjectColor } from "@/features/projects/constants";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Comment, Label, Task, TaskProgress, TaskWithProject } from "./types";

/*
 * Read side of tasks. Queries run as the signed-in user, so RLS returns only
 * tasks in projects they can see. People and labels come back as ids; pages
 * resolve them against the workspace's people and labels lists.
 */

const TASK_COLUMNS = `
  id, project_id, title, description, status, priority, due_date, position, version,
  completed_at, created_at, updated_at, created_by,
  task_assignees ( user_id ),
  task_label_assignments ( label_id )
`;

type TaskRow = {
  id: string;
  project_id: string;
  title: string;
  description: string;
  status: Task["status"];
  priority: Task["priority"];
  due_date: string | null;
  position: number;
  version: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  task_assignees: { user_id: string }[];
  task_label_assignments: { label_id: string }[];
};

function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    position: row.position,
    version: row.version,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by,
    assigneeIds: row.task_assignees.map((a) => a.user_id),
    labelIds: row.task_label_assignments.map((l) => l.label_id),
  };
}

/** A project's tasks in board order (status, then position). */
export const listProjectTasks = cache(async (projectId: string): Promise<Task[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_COLUMNS)
    .eq("project_id", projectId)
    .order("position", { ascending: true })
    .returns<TaskRow[]>();

  if (error) throw new Error(`Could not load tasks: ${error.message}`);
  return data.map(toTask);
});

/** One task, or null when it doesn't exist or isn't visible (indistinguishable on purpose). */
export const getTask = cache(async (workspaceId: string, taskId: string): Promise<Task | null> => {
  if (!z.uuid().safeParse(taskId).success) return null;
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_COLUMNS)
    .eq("workspace_id", workspaceId)
    .eq("id", taskId)
    .returns<TaskRow[]>()
    .maybeSingle();

  if (error) throw new Error(`Could not load task: ${error.message}`);
  return data ? toTask(data) : null;
});

type TaskWithProjectRow = TaskRow & { project: { id: string; name: string; color: string } };

function toTaskWithProject(row: TaskWithProjectRow): TaskWithProject {
  return { ...toTask(row), project: { ...row.project, color: asProjectColor(row.project.color) } };
}

/**
 * Open and recently finished tasks assigned to the user in this workspace,
 * excluding archived projects.
 */
export const listMyTasks = cache(async (workspaceId: string): Promise<TaskWithProject[]> => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(
      `${TASK_COLUMNS}, project:projects!inner ( id, name, color ), mine:task_assignees!inner ( user_id )`,
    )
    .eq("workspace_id", workspaceId)
    .eq("mine.user_id", user.id)
    .is("project.archived_at", null)
    .order("due_date", { ascending: true, nullsFirst: false })
    .returns<TaskWithProjectRow[]>();

  if (error) throw new Error(`Could not load your tasks: ${error.message}`);
  return data.map(toTaskWithProject);
});

/** Open tasks with a due date in projects the user can see (dashboard deadlines). */
export const listUpcomingTasks = cache(async (workspaceId: string): Promise<TaskWithProject[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(`${TASK_COLUMNS}, project:projects!inner ( id, name, color )`)
    .eq("workspace_id", workspaceId)
    .neq("status", "done")
    .not("due_date", "is", null)
    .is("project.archived_at", null)
    .order("due_date", { ascending: true })
    .limit(100)
    .returns<TaskWithProjectRow[]>();

  if (error) throw new Error(`Could not load deadlines: ${error.message}`);
  return data.map(toTaskWithProject);
});

/** Tasks per project the user can see, keyed by project id. */
export const getTaskProgress = cache(async (workspaceId: string): Promise<Map<string, TaskProgress>> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("project_task_counts", { p_workspace_id: workspaceId });
  if (error) throw new Error(`Could not load task counts: ${error.message}`);
  return new Map(data.map((row) => [row.project_id, { total: Number(row.total), done: Number(row.done) }]));
});

/** Tasks completed in the last 7 days, across projects the user can see. */
export const countCompletedThisWeek = cache(async (workspaceId: string): Promise<number> => {
  await requireUser();
  const supabase = await createClient();
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { count, error } = await supabase
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .gte("completed_at", weekAgo);
  if (error) throw new Error(`Could not count completed tasks: ${error.message}`);
  return count ?? 0;
});

export const listTaskComments = cache(async (taskId: string): Promise<Comment[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("task_comments")
    .select("id, author_id, body, created_at, updated_at")
    .eq("task_id", taskId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Could not load comments: ${error.message}`);
  return data.map((row) => ({
    id: row.id,
    authorId: row.author_id,
    body: row.body,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
});

export const listLabels = cache(async (workspaceId: string): Promise<Label[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("task_labels")
    .select("id, name, color")
    .eq("workspace_id", workspaceId)
    .order("name", { ascending: true });

  if (error) throw new Error(`Could not load labels: ${error.message}`);
  return data.map((label) => ({ ...label, color: asProjectColor(label.color) }));
});
