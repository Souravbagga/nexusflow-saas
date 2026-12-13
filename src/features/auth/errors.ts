import { isAuthError } from "@supabase/supabase-js";

/*
 * Turns Supabase Auth errors into messages a person can act on. Raw error
 * text is never shown: it can be technical or reveal more than intended.
 */

const MESSAGES: Record<string, string> = {
  invalid_credentials: "Incorrect email or password.",
  email_not_confirmed:
    "Confirm your email address before signing in. Check your inbox for the link we sent.",
  user_already_exists: "An account with this email already exists. Try signing in instead.",
  email_exists: "An account with this email already exists. Try signing in instead.",
  weak_password: "That password is too easy to guess. Choose a stronger one.",
  same_password: "Your new password must be different from your current one.",
  signup_disabled: "New sign-ups are currently turned off.",
  email_provider_disabled: "Email sign-in is currently turned off.",
  over_email_send_rate_limit:
    "Too many emails have been sent recently. Wait a few minutes and try again.",
  over_request_rate_limit: "Too many attempts. Wait a minute and try again.",
  otp_expired: "This link has expired or was already used. Request a new one.",
  session_not_found: "Your session has ended. Sign in again.",
  reauthentication_needed: "For security, sign in again before changing your password.",
};

export const GENERIC_AUTH_ERROR = "Something went wrong. Please try again.";

export function authErrorMessage(error: unknown): string {
  if (isAuthError(error)) {
    if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
    // Status 0 = the request never reached Supabase (offline, wrong URL, DNS).
    if (error.status === 0) {
      return "Can't reach the sign-in service. Check your connection and try again.";
    }
  }
  console.error("[auth] unexpected error:", error);
  return GENERIC_AUTH_ERROR;
}
