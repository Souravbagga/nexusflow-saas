import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { WorkspaceSummary } from "./types";

/*
 * Read side of workspaces. Every query runs as the signed-in user, so RLS
 * only ever returns workspaces they belong to. React's cache() means the
 * layout, sidebar and page share one database round trip per request.
 */

export const listMyWorkspaces = cache(async (): Promise<WorkspaceSummary[]> => {
  const user = await requireUser();
  const supabase = await createClient();

  // RLS lets members see each other's memberships, so filter to our own rows.
  const { data, error } = await supabase
    .from("workspace_members")
    .select("role, workspace:workspaces!inner(id, name, slug)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Could not load workspaces: ${error.message}`);

  return data.map(({ role, workspace }) => ({ ...workspace, role }));
});

/**
 * The workspace for a URL slug, with the caller's role, or null when it does
 * not exist or the caller is not a member. The two cases are deliberately
 * indistinguishable, so slugs of other companies can't be probed.
 */
export const getWorkspaceBySlug = cache(
  async (slug: string): Promise<WorkspaceSummary | null> => {
    const workspaces = await listMyWorkspaces();
    return workspaces.find((workspace) => workspace.slug === slug) ?? null;
  },
);
