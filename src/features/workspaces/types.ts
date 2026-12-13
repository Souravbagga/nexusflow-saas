import type { WorkspaceRole } from "./roles";

/** A workspace as seen by one member: safe to pass to Client Components. */
export type WorkspaceSummary = {
  id: string;
  name: string;
  slug: string;
  role: WorkspaceRole;
};
