import type { Enums } from "@/lib/supabase/database.types";

export type WorkspaceRole = Enums<"workspace_role">;

export const roleLabels: Record<WorkspaceRole, string> = {
  owner: "Owner",
  admin: "Admin",
  manager: "Manager",
  member: "Member",
};

/*
 * What each role may do, for deciding what the UI offers. This is a
 * convenience only: the database enforces the same rules with RLS policies,
 * so hiding a button is never the protection.
 */
const permissions = {
  "workspace:update": ["owner", "admin"],
  "workspace:delete": ["owner"],
} as const satisfies Record<string, readonly WorkspaceRole[]>;

export type WorkspacePermission = keyof typeof permissions;

export function can(role: WorkspaceRole, permission: WorkspacePermission): boolean {
  return (permissions[permission] as readonly WorkspaceRole[]).includes(role);
}
