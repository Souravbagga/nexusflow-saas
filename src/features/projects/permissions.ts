import type { WorkspaceRole } from "@/features/workspaces/roles";
import type { ProjectRole } from "./constants";

/*
 * Mirrors the RLS rules in supabase/migrations/*_projects.sql, so the UI only
 * offers what will succeed. The database is still what enforces them.
 */

export function canCreateProject(workspaceRole: WorkspaceRole): boolean {
  return workspaceRole === "owner" || workspaceRole === "admin" || workspaceRole === "manager";
}

/** Edit details, archive, delete and manage members. */
export function canManageProject(workspaceRole: WorkspaceRole, projectRole: ProjectRole | null): boolean {
  if (workspaceRole === "owner" || workspaceRole === "admin") return true;
  return workspaceRole === "manager" && projectRole === "lead";
}

/** Only these workspace roles may be made a project lead. */
export function canLeadProject(workspaceRole: WorkspaceRole): boolean {
  return canCreateProject(workspaceRole);
}
