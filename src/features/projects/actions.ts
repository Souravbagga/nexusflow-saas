"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { workspaceHref } from "@/config/navigation";
import { listMyWorkspaces } from "@/features/workspaces/queries";
import { GENERIC_ERROR, invalidInput, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { canCreateProject, canManageProject } from "./permissions";
import { addMembersSchema, createProjectSchema, projectDetailsSchema } from "./schemas";

/*
 * Every action re-checks the user and validates its input. The permission
 * checks only produce friendly messages: RLS policies in Postgres are what
 * actually block an unauthorized change.
 */

const NOT_ALLOWED: ActionResult = {
  ok: false,
  error: "You don't have permission to change this project.",
};
const NOT_FOUND: ActionResult = { ok: false, error: "This project no longer exists." };

function databaseError(error: PostgrestError, context: string): ActionResult {
  if (error.code === "23503") {
    return { ok: false, error: "Someone you picked is no longer in this workspace." };
  }
  if (error.hint === "lead_requires_manager") {
    return { ok: false, error: "Only owners, admins and managers can lead a project." };
  }
  if (error.code === "42501") return NOT_ALLOWED;
  console.error(`[projects] ${context}:`, error.code, error.message);
  return { ok: false, error: GENERIC_ERROR };
}

function revalidateWorkspace() {
  // Project names and counts show on the dashboard, list and detail pages.
  revalidatePath("/w/[workspace]", "layout");
}

/** The project (if visible to the user) with its workspace and the user's role in it. */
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
  if (error) {
    console.error("[projects] load:", error.code, error.message);
    return null;
  }
  if (!data) return null;

  const workspace = (await listMyWorkspaces()).find((w) => w.id === data.workspace_id);
  if (!workspace) return null;

  const myRole = data.project_members[0]?.role ?? null;
  return {
    id: data.id,
    workspace,
    userId: user.id,
    canManage: canManageProject(workspace.role, myRole),
    supabase,
  };
}

function nullableDate(value: string) {
  return value === "" ? null : value;
}

export async function createProject(workspaceId: unknown, input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const workspace = (await listMyWorkspaces()).find((w) => w.id === workspaceId);
  if (!workspace || !canCreateProject(workspace.role)) {
    return { ok: false, error: "Only owners, admins and managers can create projects." };
  }

  const { name, description, status, color, startDate, dueDate, memberIds } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_project", {
    p_workspace_id: workspace.id,
    p_name: name,
    p_description: description,
    p_status: status,
    p_color: color,
    // Generated RPC types don't mark arguments nullable; the SQL accepts null.
    p_start_date: nullableDate(startDate) as string,
    p_due_date: nullableDate(dueDate) as string,
    p_member_ids: memberIds,
  });
  if (error) return databaseError(error, "create");

  revalidateWorkspace();
  redirect(workspaceHref(workspace.slug, `projects/${data.id}`));
}

export async function updateProject(projectId: unknown, input: unknown): Promise<ActionResult> {
  const parsed = projectDetailsSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const project = await loadProject(projectId);
  if (!project) return NOT_FOUND;
  if (!project.canManage) return NOT_ALLOWED;

  const { name, description, status, color, startDate, dueDate } = parsed.data;
  const { data, error } = await project.supabase
    .from("projects")
    .update({
      name,
      description,
      status,
      color,
      start_date: nullableDate(startDate),
      due_date: nullableDate(dueDate),
    })
    .eq("id", project.id)
    .select("id")
    .maybeSingle();

  if (error) return databaseError(error, "update");
  // No row back means RLS filtered the update out.
  if (!data) return NOT_ALLOWED;

  revalidateWorkspace();
  return { ok: true, message: "Project saved." };
}

export async function setProjectArchived(projectId: unknown, archived: unknown): Promise<ActionResult> {
  if (typeof archived !== "boolean") return { ok: false, error: GENERIC_ERROR };
  const project = await loadProject(projectId);
  if (!project) return NOT_FOUND;
  if (!project.canManage) return NOT_ALLOWED;

  const { data, error } = await project.supabase
    .from("projects")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", project.id)
    .select("id")
    .maybeSingle();

  if (error) return databaseError(error, "archive");
  if (!data) return NOT_ALLOWED;

  revalidateWorkspace();
  return { ok: true, message: archived ? "Project archived." : "Project restored." };
}

/** Deletes the project and, by cascade, its memberships (and later its tasks). */
export async function deleteProject(projectId: unknown): Promise<ActionResult> {
  const project = await loadProject(projectId);
  if (!project) return NOT_FOUND;
  if (!project.canManage) return NOT_ALLOWED;

  const { data, error } = await project.supabase
    .from("projects")
    .delete()
    .eq("id", project.id)
    .select("id")
    .maybeSingle();

  if (error) return databaseError(error, "delete");
  if (!data) return NOT_ALLOWED;

  revalidateWorkspace();
  redirect(workspaceHref(project.workspace.slug, "projects"));
}

export async function addProjectMembers(projectId: unknown, userIds: unknown): Promise<ActionResult> {
  const parsed = addMembersSchema.safeParse(userIds);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? GENERIC_ERROR };
  const project = await loadProject(projectId);
  if (!project) return NOT_FOUND;
  if (!project.canManage) return NOT_ALLOWED;

  const rows = [...new Set(parsed.data)].map((userId) => ({
    project_id: project.id,
    workspace_id: project.workspace.id,
    user_id: userId,
    role: "member" as const,
  }));
  // Someone who is already a member is skipped, not an error.
  const { error } = await project.supabase
    .from("project_members")
    .upsert(rows, { onConflict: "project_id,user_id", ignoreDuplicates: true });

  if (error) return databaseError(error, "add members");

  revalidateWorkspace();
  return { ok: true, message: rows.length === 1 ? "Member added." : `${rows.length} members added.` };
}

const projectRoleSchema = z.enum(["lead", "member"]);

export async function setProjectMemberRole(
  projectId: unknown,
  userId: unknown,
  role: unknown,
): Promise<ActionResult> {
  const parsedUser = z.uuid().safeParse(userId);
  const parsedRole = projectRoleSchema.safeParse(role);
  if (!parsedUser.success || !parsedRole.success) return { ok: false, error: GENERIC_ERROR };
  const project = await loadProject(projectId);
  if (!project) return NOT_FOUND;
  if (!project.canManage) return NOT_ALLOWED;

  const { data, error } = await project.supabase
    .from("project_members")
    .update({ role: parsedRole.data })
    .eq("project_id", project.id)
    .eq("user_id", parsedUser.data)
    .select("id")
    .maybeSingle();

  if (error) return databaseError(error, "change role");
  if (!data) return NOT_ALLOWED;

  revalidateWorkspace();
  return { ok: true, message: "Role updated." };
}

/** Removes someone from the project. Anyone may remove themselves (leave). */
export async function removeProjectMember(projectId: unknown, userId: unknown): Promise<ActionResult> {
  const parsedUser = z.uuid().safeParse(userId);
  if (!parsedUser.success) return { ok: false, error: GENERIC_ERROR };
  const project = await loadProject(projectId);
  if (!project) return NOT_FOUND;
  const leaving = parsedUser.data === project.userId;
  if (!leaving && !project.canManage) return NOT_ALLOWED;

  const { data, error } = await project.supabase
    .from("project_members")
    .delete()
    .eq("project_id", project.id)
    .eq("user_id", parsedUser.data)
    .select("id")
    .maybeSingle();

  if (error) return databaseError(error, "remove member");
  if (!data) return NOT_ALLOWED;

  revalidateWorkspace();
  // Someone who leaves may no longer be able to see the project at all.
  if (leaving && !canSeeAllProjects(project.workspace.role)) {
    redirect(workspaceHref(project.workspace.slug, "projects"));
  }
  return { ok: true, message: leaving ? "You left the project." : "Member removed." };
}

function canSeeAllProjects(role: string) {
  return role === "owner" || role === "admin";
}
