import "server-only";
import { cache } from "react";
import { z } from "zod";
import type { WorkspaceSummary } from "@/features/workspaces/types";
import { requireUser } from "@/lib/auth/session";
import { displayName } from "@/lib/format/display-name";
import { createClient } from "@/lib/supabase/server";
import { asProjectColor } from "./constants";
import { canManageProject } from "./permissions";
import type { Person, Project, ProjectMember } from "./types";

/*
 * Read side of projects. Queries run as the signed-in user, so RLS decides
 * which projects come back: owners and admins get all of them, everyone else
 * only the projects they belong to.
 */

// project_members has a composite foreign key to workspace_members, which
// links on to the profile. That also gives each member's workspace role.
const PROJECT_COLUMNS = `
  id, name, description, status, color, start_date, due_date, archived_at, created_at, updated_at,
  project_members (
    role,
    workspace_member:workspace_members!inner (
      role,
      profile:profiles!inner ( id, full_name, email, avatar_url )
    )
  )
`;

type ProjectRow = {
  id: string;
  name: string;
  description: string;
  status: Project["status"];
  color: string;
  start_date: string | null;
  due_date: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  project_members: {
    role: ProjectMember["role"];
    workspace_member: {
      role: Person["workspaceRole"];
      profile: { id: string; full_name: string; email: string; avatar_url: string | null };
    };
  }[];
};

function byLeadThenName(a: ProjectMember, b: ProjectMember) {
  if (a.role !== b.role) return a.role === "lead" ? -1 : 1;
  return displayName(a).localeCompare(displayName(b));
}

function toProject(row: ProjectRow, userId: string, workspace: WorkspaceSummary): Project {
  const members: ProjectMember[] = row.project_members
    .map(({ role, workspace_member: { role: workspaceRole, profile } }) => ({
      id: profile.id,
      fullName: profile.full_name,
      email: profile.email,
      avatarUrl: profile.avatar_url,
      workspaceRole,
      role,
    }))
    .sort(byLeadThenName);
  const myRole = members.find((member) => member.id === userId)?.role ?? null;

  return {
    id: row.id,
    name: row.name,
    description: row.description,
    status: row.status,
    color: asProjectColor(row.color),
    startDate: row.start_date,
    dueDate: row.due_date,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    members,
    myRole,
    canManage: canManageProject(workspace.role, myRole),
  };
}

/** Every project the user can see in the workspace, most recently changed first. */
export const listProjects = cache(async (workspace: WorkspaceSummary): Promise<Project[]> => {
  const user = await requireUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("projects")
    .select(PROJECT_COLUMNS)
    .eq("workspace_id", workspace.id)
    .order("updated_at", { ascending: false })
    .returns<ProjectRow[]>();

  if (error) throw new Error(`Could not load projects: ${error.message}`);
  return data.map((row) => toProject(row, user.id, workspace));
});

/**
 * One project, or null when it doesn't exist, is in another workspace, or
 * the user can't see it. The cases look the same from outside on purpose.
 */
export const getProject = cache(
  async (workspace: WorkspaceSummary, projectId: string): Promise<Project | null> => {
    if (!z.uuid().safeParse(projectId).success) return null;
    const user = await requireUser();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("projects")
      .select(PROJECT_COLUMNS)
      .eq("workspace_id", workspace.id)
      .eq("id", projectId)
      .returns<ProjectRow[]>()
      .maybeSingle();

    if (error) throw new Error(`Could not load project: ${error.message}`);
    return data ? toProject(data, user.id, workspace) : null;
  },
);

/** Everyone in the workspace, for member pickers. */
export const listWorkspacePeople = cache(async (workspaceId: string): Promise<Person[]> => {
  await requireUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("workspace_members")
    .select("role, profile:profiles!inner ( id, full_name, email, avatar_url )")
    .eq("workspace_id", workspaceId);

  if (error) throw new Error(`Could not load workspace members: ${error.message}`);

  return data
    .map(({ role, profile }) => ({
      id: profile.id,
      fullName: profile.full_name,
      email: profile.email,
      avatarUrl: profile.avatar_url,
      workspaceRole: role,
    }))
    .sort((a, b) => displayName(a).localeCompare(displayName(b)));
});
