import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  email: string;
  fullName: string;
  lastWorkspaceId: string | null;
};

/**
 * The signed-in user's profile. Falls back to the session's data if the row
 * is missing, so a broken trigger never locks someone out of the app.
 */
export const getMyProfile = cache(async (): Promise<Profile> => {
  const user = await requireUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, last_workspace_id")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new Error(`Could not load profile: ${error.message}`);
  if (!data) {
    console.error("[profile] missing profile row for user", user.id);
    return { id: user.id, email: user.email, fullName: user.fullName ?? "", lastWorkspaceId: null };
  }

  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    lastWorkspaceId: data.last_workspace_id,
  };
});
