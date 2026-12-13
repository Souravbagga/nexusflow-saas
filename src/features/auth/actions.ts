"use server";

import { redirect } from "next/navigation";
import { siteConfig } from "@/config/site";
import { authRoutes, safeRedirectPath } from "@/lib/auth/routes";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { authErrorMessage } from "./errors";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "./schemas";
import { invalidInput, type ActionResult } from "@/lib/action-result";

/*
 * Server actions are public HTTP endpoints: anyone can call them with any
 * payload. So every action takes `unknown`, re-validates with the same Zod
 * schema the form uses, and never trusts a redirect target from the client.
 */

const NOT_CONFIGURED: ActionResult = {
  ok: false,
  error:
    "Authentication is not set up yet. Add your Supabase keys to .env.local and restart the dev server.",
};

/** Email links land on /auth/confirm, which signs the user in, then forwards to `next`. */
function confirmUrl(next: string): string {
  const url = new URL(authRoutes.confirm, siteConfig.url);
  url.searchParams.set("next", next);
  return url.toString();
}

export async function signIn(input: unknown, next?: string | null): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { ok: false, error: authErrorMessage(error) };

  redirect(safeRedirectPath(next));
}

export async function signUp(input: unknown): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const { email, password, fullName } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Display data only. Never put roles or permissions in user_metadata:
      // the user can change it. Phase 3 copies it into `profiles`.
      data: { full_name: fullName },
      // Built from configuration, not the request's Host header, so it
      // cannot be pointed at another site.
      emailRedirectTo: confirmUrl(authRoutes.afterSignIn),
    },
  });
  if (error) return { ok: false, error: authErrorMessage(error) };

  // With "Confirm email" on (the default), there is no session until the
  // link is clicked. Supabase also returns no session for an address that
  // already has an account, so this page never reveals whether one exists.
  if (!data.session) redirect(authRoutes.verifyEmail);

  redirect(authRoutes.afterSignIn);
}

export async function requestPasswordReset(input: unknown): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: confirmUrl(authRoutes.resetPassword),
  });

  // Rate limits are worth telling the user about. Everything else gets the
  // same answer, so the form can't be used to test which emails have accounts.
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { ok: false, error: authErrorMessage(error) };
  }
  if (error) console.error("[auth] resetPasswordForEmail:", error.code ?? error.message);

  return {
    ok: true,
    message:
      "If an account exists for that address, a password reset link is on its way. It expires in 1 hour.",
  };
}

export async function updatePassword(input: unknown): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const supabase = await createClient();
  // getUser() asks the Auth server directly, so a session revoked a moment
  // ago is caught before a sensitive change.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      error: "Your reset link has expired. Request a new one to continue.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, error: authErrorMessage(error) };

  redirect(authRoutes.afterSignIn);
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    // "local" ends this browser's session only; other devices stay signed in.
    await supabase.auth.signOut({ scope: "local" });
  }
  redirect(authRoutes.login);
}

/** Settings → Security. Like updatePassword, but stays on the page. */
export async function changePassword(input: unknown): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const supabase = await createClient();
  // getUser() checks with the Auth server: a revoked session can't do this.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Your session has ended. Sign in again." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, error: authErrorMessage(error) };

  return { ok: true, message: "Password updated." };
}

/** Ends every session for this account except the current browser's. */
export async function signOutOtherSessions(): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "others" });
  if (error) return { ok: false, error: authErrorMessage(error) };
  return { ok: true, message: "Signed out of all other sessions." };
}
