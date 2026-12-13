import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { authRoutes } from "./routes";

/*
 * Data access layer for "who is the current user?".
 *
 * Every server-side check goes through here, never through getSession():
 * getClaims() verifies the JWT's signature, so a forged or tampered cookie
 * is rejected. React's cache() dedupes the lookup within one request.
 */

export type SessionUser = {
  id: string;
  email: string;
  /** Name from sign-up (JWT metadata). For display, prefer the profile (getMyProfile). */
  fullName: string | null;
};

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  // getClaims() compares the token's expiry with Date.now(). With Partial
  // Prefetching, cookies can resolve during a prefetch prerender, where a
  // clock read is not allowed, so mark everything below as request-time.
  // This also stops a build without keys from baking the signed-out state
  // into static HTML.
  await io();

  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data) return null;

  const { claims } = data;
  const fullName = claims.user_metadata?.full_name;

  return {
    id: claims.sub,
    email: claims.email ?? "",
    fullName: typeof fullName === "string" && fullName.trim() ? fullName.trim() : null,
  };
});

/** For pages and actions that need a user. Redirects to /login otherwise. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(authRoutes.login);
  return user;
}
