import type { WorkspaceRole } from "@/features/workspaces/roles";

/** Mirrors the task_labels RLS policies. */
export function canManageLabels(role: WorkspaceRole): boolean {
  return role === "owner" || role === "admin" || role === "manager";
}
