"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { workspaceHref } from "@/config/navigation";
import { canManageProject } from "@/features/projects/permissions";
import { listMyWorkspaces } from "@/features/workspaces/queries";
import { GENERIC_ERROR, invalidInput, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  commentSchema,
  createTaskSchema,
  idListSchema,
  labelSchema,
  taskPatchSchema,
} from "./schemas";
import { canManageLabels } from "./permissions";
import { taskStatuses, type TaskStatus } from "./constants";
import type { Label } from "./types";

/*
 * Every action re-checks the user and validates its input. The permission
 * checks produce friendly messages; RLS and triggers in Postgres are what
 * actually stop an unauthorized change.
 */

const NOT_ALLOWED: ActionResult = { ok: false, error: "You don't have permission to change this task." };
const NOT_FOUND: ActionResult = { ok: false, error: "This task no longer exists." };

function databaseError(error: PostgrestError, context: string): ActionResult {
  if (error.code === "23503") {
    return { ok: false, error: "Someone you picked is no longer in this project, or a label was deleted." };
  }
  if (error.hint === "assignee_status_only") {
    return { ok: false, error: "As an assignee you can change the status. Ask the project lead for other changes." };
  }
  if (error.code === "23505") return { ok: false, error: "A label with that name already exists." };
  if (error.code === "42501") return NOT_ALLOWED;
  console.error(`[tasks] ${context}:`, error.code, error.message);
  return { ok: false, error: GENERIC_ERROR };
}

function revalidateWorkspace() {
  // Tasks show on the dashboard, My tasks, project and task pages.
  revalidatePath("/w/[workspace]", "layout");
}

/** The project, if visible, with the caller's rights in it. */
async function loadProject(projectId: unknown) {
  const user = await requireUser();
  const id = z.uuid().safeParse(projectId);
  if (!id.success) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("id, workspace_id, project_members ( user_id, role )")
    .eq("id", id.data)
    .eq("project_members.user_id", user.id)
    .maybeSingle();
  if (error || !data) return null;

  const workspace = (await listMyWorkspaces()).find((w) => w.id === data.workspace_id);
  if (!workspace) return null;
  const myRole = data.project_members[0]?.role ?? null;
  return { id: data.id, workspace, userId: user.id, canManage: canManageProject(workspace.role, myRole), supabase };
}

/** The task, if visible, with the caller's rights in it. */
async function loadTask(taskId: unknown) {
  const id = z.uuid().safeParse(taskId);
  if (!id.success) return null;
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("id, project_id, task_assignees ( user_id )")
    .eq("id", id.data)
    .maybeSingle();
  if (error || !data) return null;

  const project = await loadProject(data.project_id);
  if (!project) return null;
  const isAssignee = data.task_assignees.some((a) => a.user_id === user.id);
  return { id: data.id, project, isAssignee, assigneeIds: data.task_assignees.map((a) => a.user_id) };
}

function nullableDate(value: string) {
  return value === "" ? null : value;
}

export async function createTask(projectId: unknown, input: unknown): Promise<ActionResult> {
  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const project = await loadProject(projectId);
  if (!project) return { ok: false, error: "This project no longer exists." };
  if (!project.canManage) return { ok: false, error: "Only people who manage this project can add tasks." };

  const { title, description, status, priority, dueDate, assigneeIds, labelIds } = parsed.data;
  const { error } = await project.supabase.rpc("create_task", {
    p_project_id: project.id,
    p_title: title,
    p_description: description,
    p_status: status,
    p_priority: priority,
    // Generated RPC types don't mark arguments nullable; the SQL accepts null.
    p_due_date: nullableDate(dueDate) as string,
    p_assignee_ids: assigneeIds,
    p_label_ids: labelIds,
  });
  if (error) return databaseError(error, "create");

  revalidateWorkspace();
  return { ok: true, message: "Task created." };
}

/** Changes any of a task's own fields. Assignees may only change the status. */
export async function updateTask(taskId: unknown, patch: unknown): Promise<ActionResult> {
  const parsed = taskPatchSchema.safeParse(patch);
  if (!parsed.success) return invalidInput(parsed.error);
  const task = await loadTask(taskId);
  if (!task) return NOT_FOUND;

  const onlyStatus = Object.keys(parsed.data).every((key) => key === "status");
  if (!task.project.canManage && !(task.isAssignee && onlyStatus)) return NOT_ALLOWED;

  const { dueDate, ...rest } = parsed.data;
  const { data, error } = await task.project.supabase
    .from("tasks")
    .update({ ...rest, ...(dueDate !== undefined ? { due_date: nullableDate(dueDate) } : {}) })
    .eq("id", task.id)
    .select("id")
    .maybeSingle();

  if (error) return databaseError(error, "update");
  if (!data) return NOT_ALLOWED;

  revalidateWorkspace();
  return { ok: true, message: "Task updated." };
}

const moveSchema = z.object({
  status: z.enum(taskStatuses),
  afterId: z.uuid().nullable(),
  beforeId: z.uuid().nullable(),
  expectedVersion: z.number().int().positive(),
});

export type MoveTaskResult =
  | { ok: true; task: { id: string; status: TaskStatus; position: number; version: number } }
  | { ok: false; error: string; stale?: boolean };

/**
 * Moves a task on the board: new status and its place between two
 * neighbours. Fails with `stale` when the task changed since the board loaded.
 */
export async function moveTask(taskId: unknown, input: unknown): Promise<MoveTaskResult> {
  await requireUser();
  const id = z.uuid().safeParse(taskId);
  const parsed = moveSchema.safeParse(input);
  if (!id.success || !parsed.success) return { ok: false, error: GENERIC_ERROR };

  const { status, afterId, beforeId, expectedVersion } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("move_task", {
    p_task_id: id.data,
    p_status: status,
    // Generated RPC types don't mark arguments nullable; the SQL accepts null.
    p_after_task_id: afterId as string,
    p_before_task_id: beforeId as string,
    p_expected_version: expectedVersion,
  });

  if (error) {
    if (error.hint === "stale") {
      return { ok: false, stale: true, error: "Someone else changed this task. The board has been refreshed." };
    }
    if (error.hint === "not_allowed") {
      return { ok: false, error: "Only the project lead and the task's assignees can move it." };
    }
    if (error.hint === "archived") return { ok: false, error: "This project is archived. Restore it to make changes." };
    if (error.hint === "not_found") return { ok: false, stale: true, error: "This task no longer exists." };
    if (error.hint === "bad_neighbour") {
      return { ok: false, stale: true, error: "The board was out of date. It has been refreshed." };
    }
    console.error("[tasks] move:", error.code, error.message);
    return { ok: false, error: GENERIC_ERROR };
  }

  revalidateWorkspace();
  return { ok: true, task: { id: data.id, status: data.status, position: data.position, version: data.version } };
}

export async function deleteTask(taskId: unknown): Promise<ActionResult> {
  const task = await loadTask(taskId);
  if (!task) return NOT_FOUND;
  if (!task.project.canManage) return NOT_ALLOWED;

  const { data, error } = await task.project.supabase
    .from("tasks")
    .delete()
    .eq("id", task.id)
    .select("id")
    .maybeSingle();
  if (error) return databaseError(error, "delete");
  if (!data) return NOT_ALLOWED;

  revalidateWorkspace();
  redirect(workspaceHref(task.project.workspace.slug, `projects/${task.project.id}`));
}

/** Replaces the task's assignees with `userIds`. */
export async function setTaskAssignees(taskId: unknown, userIds: unknown): Promise<ActionResult> {
  const parsed = idListSchema.safeParse(userIds);
  if (!parsed.success) return { ok: false, error: GENERIC_ERROR };
  const task = await loadTask(taskId);
  if (!task) return NOT_FOUND;
  if (!task.project.canManage) return NOT_ALLOWED;

  const wanted = new Set(parsed.data);
  const toRemove = task.assigneeIds.filter((id) => !wanted.has(id));
  const toAdd = [...wanted].filter((id) => !task.assigneeIds.includes(id));
  const { supabase } = task.project;

  if (toRemove.length > 0) {
    const { error } = await supabase
      .from("task_assignees")
      .delete()
      .eq("task_id", task.id)
      .in("user_id", toRemove);
    if (error) return databaseError(error, "unassign");
  }
  if (toAdd.length > 0) {
    const { error } = await supabase
      .from("task_assignees")
      .upsert(
        toAdd.map((userId) => ({ task_id: task.id, project_id: task.project.id, user_id: userId })),
        { onConflict: "task_id,user_id", ignoreDuplicates: true },
      );
    if (error) return databaseError(error, "assign");
  }

  revalidateWorkspace();
  return { ok: true, message: "Assignees updated." };
}

/** Replaces the task's labels with `labelIds`. */
export async function setTaskLabels(taskId: unknown, labelIds: unknown): Promise<ActionResult> {
  const parsed = idListSchema.safeParse(labelIds);
  if (!parsed.success) return { ok: false, error: GENERIC_ERROR };
  const task = await loadTask(taskId);
  if (!task) return NOT_FOUND;
  if (!task.project.canManage) return NOT_ALLOWED;

  const { supabase } = task.project;
  const { data: current, error: readError } = await supabase
    .from("task_label_assignments")
    .select("label_id")
    .eq("task_id", task.id);
  if (readError) return databaseError(readError, "read labels");

  const currentIds = current.map((row) => row.label_id);
  const wanted = new Set(parsed.data);
  const toRemove = currentIds.filter((id) => !wanted.has(id));
  const toAdd = [...wanted].filter((id) => !currentIds.includes(id));

  if (toRemove.length > 0) {
    const { error } = await supabase
      .from("task_label_assignments")
      .delete()
      .eq("task_id", task.id)
      .in("label_id", toRemove);
    if (error) return databaseError(error, "unlabel");
  }
  if (toAdd.length > 0) {
    const { error } = await supabase.from("task_label_assignments").upsert(
      toAdd.map((labelId) => ({
        task_id: task.id,
        label_id: labelId,
        workspace_id: task.project.workspace.id,
      })),
      { onConflict: "task_id,label_id", ignoreDuplicates: true },
    );
    if (error) return databaseError(error, "label");
  }

  revalidateWorkspace();
  return { ok: true, message: "Labels updated." };
}

export async function createLabel(
  workspaceId: unknown,
  input: unknown,
): Promise<ActionResult & { label?: Label }> {
  const parsed = labelSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  await requireUser();
  const workspace = (await listMyWorkspaces()).find((w) => w.id === workspaceId);
  if (!workspace || !canManageLabels(workspace.role)) {
    return { ok: false, error: "Only owners, admins and managers can create labels." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("task_labels")
    .insert({ workspace_id: workspace.id, name: parsed.data.name, color: parsed.data.color })
    .select("id, name")
    .single();
  if (error) return databaseError(error, "create label");

  revalidateWorkspace();
  return { ok: true, message: "Label created.", label: { id: data.id, name: data.name, color: parsed.data.color } };
}

export async function addComment(taskId: unknown, input: unknown): Promise<ActionResult> {
  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const task = await loadTask(taskId);
  if (!task) return NOT_FOUND;

  const { error } = await task.project.supabase.from("task_comments").insert({
    task_id: task.id,
    workspace_id: task.project.workspace.id,
    body: parsed.data.body,
  });
  if (error) return databaseError(error, "comment");

  revalidateWorkspace();
  return { ok: true, message: "Comment added." };
}

export async function updateComment(commentId: unknown, input: unknown): Promise<ActionResult> {
  const id = z.uuid().safeParse(commentId);
  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (!id.success) return { ok: false, error: GENERIC_ERROR };
  await requireUser();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("task_comments")
    .update({ body: parsed.data.body })
    .eq("id", id.data)
    .select("id")
    .maybeSingle();
  if (error) return databaseError(error, "edit comment");
  if (!data) return { ok: false, error: "You can only edit your own comments." };

  revalidateWorkspace();
  return { ok: true, message: "Comment updated." };
}

export async function deleteComment(commentId: unknown): Promise<ActionResult> {
  const id = z.uuid().safeParse(commentId);
  if (!id.success) return { ok: false, error: GENERIC_ERROR };
  await requireUser();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("task_comments")
    .delete()
    .eq("id", id.data)
    .select("id")
    .maybeSingle();
  if (error) return databaseError(error, "delete comment");
  if (!data) return { ok: false, error: "You can't delete this comment." };

  revalidateWorkspace();
  return { ok: true, message: "Comment deleted." };
}
