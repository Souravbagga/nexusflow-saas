import type { WorkspaceRole } from "@/features/workspaces/roles";
import type { ProjectColor, ProjectRole, ProjectStatus } from "./constants";

/** A person in the workspace, as shown in pickers and avatar stacks. */
export type Person = {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  workspaceRole: WorkspaceRole;
};

export type ProjectMember = Person & { role: ProjectRole };

/** Safe to pass to Client Components. */
export type Project = {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  color: ProjectColor;
  /** YYYY-MM-DD or null. */
  startDate: string | null;
  dueDate: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Leads first, then by name. */
  members: ProjectMember[];
  /** The viewer's role in the project, or null when they see it as owner/admin. */
  myRole: ProjectRole | null;
  /** Whether the viewer may edit, archive, delete and manage members. */
  canManage: boolean;
};
