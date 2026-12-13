"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { workspaceHref } from "@/config/navigation";
import { fieldError, GENERIC_ERROR, invalidInput, type ActionResult } from "@/lib/action-result";
import { authRoutes } from "@/lib/auth/routes";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { listMyWorkspaces } from "./queries";
import { can, type WorkspacePermission } from "./roles";
import { renameWorkspaceSchema, workspaceFormSchema, workspaceUrlSchema } from "./schemas";

/*
 * Every action re-checks the user and validates input. The role checks here
 * only produce friendly messages: RLS in Postgres is what actually stops an
 * unauthorized write, even if these checks were bypassed.
 */

const SLUG_TAKEN = "That URL is already taken. Try another.";

function databaseError(error: PostgrestError, context: string): ActionResult {
  if (error.code === "23505") return fieldError("slug", SLUG_TAKEN);
  if (error.hint === "workspace_limit") {
    return { ok: false, error: "You've reached the limit of 10 workspaces you can own." };
  }
  console.error(`[workspaces] ${context}:`, error.code, error.message);
  return { ok: false, error: GENERIC_ERROR };
}

/** The caller's membership in a workspace, if it allows `permission`. */
async function authorize(workspaceId: unknown, permission: WorkspacePermission) {
  await requireUser();
  const workspace = (await listMyWorkspaces()).find((w) => w.id === workspaceId);
  return workspace && can(workspace.role, permission) ? workspace : null;
}

const NOT_ALLOWED: ActionResult = {
  ok: false,
  error: "Only workspace owners and admins can change this.",
};

export async function createWorkspace(input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = workspaceFormSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_workspace", {
    p_name: parsed.data.name,
    p_slug: parsed.data.slug,
  });
  if (error) return databaseError(error, "create");

  redirect(workspaceHref(data.slug));
}

export async function renameWorkspace(workspaceId: unknown, input: unknown): Promise<ActionResult> {
  const parsed = renameWorkspaceSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const workspace = await authorize(workspaceId, "workspace:update");
  if (!workspace) return NOT_ALLOWED;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspaces")
    .update({ name: parsed.data.name })
    .eq("id", workspace.id)
    .select("id")
    .maybeSingle();

  if (error) return databaseError(error, "rename");
  // No row back means RLS filtered the update out.
  if (!data) return NOT_ALLOWED;

  // The name shows in every page's sidebar, so refresh the whole layout.
  revalidatePath("/w/[workspace]", "layout");
  return { ok: true, message: "Workspace name saved." };
}

export async function changeWorkspaceUrl(workspaceId: unknown, input: unknown): Promise<ActionResult> {
  const parsed = workspaceUrlSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const workspace = await authorize(workspaceId, "workspace:update");
  if (!workspace) return NOT_ALLOWED;
  if (parsed.data.slug === workspace.slug) return { ok: true, message: "No changes to save." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspaces")
    .update({ slug: parsed.data.slug })
    .eq("id", workspace.id)
    .select("slug")
    .maybeSingle();

  if (error) return databaseError(error, "change url");
  if (!data) return NOT_ALLOWED;

  revalidatePath("/w/[workspace]", "layout");
  redirect(workspaceHref(data.slug, "settings/workspace"));
}

/**
 * Permanently deletes a workspace and, through foreign-key cascades,
 * everything in it. The typed confirmation is checked on the server too.
 */
export async function deleteWorkspace(workspaceId: unknown, confirmation: unknown): Promise<ActionResult> {
  const workspace = await authorize(workspaceId, "workspace:delete");
  if (!workspace) return { ok: false, error: "Only the workspace owner can delete it." };
  if (typeof confirmation !== "string" || confirmation.trim() !== workspace.name) {
    return fieldError("confirmation", "Type the workspace name exactly as shown.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspaces")
    .delete()
    .eq("id", workspace.id)
    .select("id")
    .maybeSingle();

  if (error) return databaseError(error, "delete");
  if (!data) return { ok: false, error: "Only the workspace owner can delete it." };

  revalidatePath("/w/[workspace]", "layout");
  // /app picks another workspace, or onboarding if this was the last one.
  redirect(authRoutes.afterSignIn);
}

/** Remembers the choice for the next sign-in, then opens the workspace. */
export async function switchWorkspace(workspaceId: unknown): Promise<void> {
  const user = await requireUser();
  const workspace = (await listMyWorkspaces()).find((w) => w.id === workspaceId);
  if (!workspace) redirect(authRoutes.afterSignIn);

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ last_workspace_id: workspace.id })
    .eq("id", user.id);
  // Not worth failing the navigation over: worst case, next sign-in opens
  // a different workspace.
  if (error) console.error("[workspaces] remember last workspace:", error.message);

  redirect(workspaceHref(workspace.slug));
}
