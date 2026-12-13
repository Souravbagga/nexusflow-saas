import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { authRoutes, safeRedirectPath } from "@/lib/auth/routes";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/*
 * Every auth email link lands here: sign-up confirmation, password recovery,
 * email change. Exchanging the token sets the session cookie, then the user
 * is forwarded to `next` (validated, so it can't point to another site).
 *
 * Two link styles are supported:
 *  - token_hash + type: the recommended custom email templates (see README).
 *    Works even if the link is opened in a different browser.
 *  - code: Supabase's default templates (PKCE). Only works in the browser
 *    that started the flow.
 */
const EMAIL_OTP_TYPES: readonly EmailOtpType[] = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
];

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return value !== null && (EMAIL_OTP_TYPES as readonly string[]).includes(value);
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const code = searchParams.get("code");
  const next = safeRedirectPath(searchParams.get("next"));

  const fail = (reason: string) =>
    NextResponse.redirect(new URL(`${authRoutes.error}?reason=${reason}`, request.url));

  if (!isSupabaseConfigured()) return fail("not_configured");

  const supabase = await createClient();

  if (tokenHash && isEmailOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, request.url));
    return fail(error.code === "otp_expired" ? "expired" : "invalid");
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
    return fail("invalid");
  }

  return fail("invalid");
}
