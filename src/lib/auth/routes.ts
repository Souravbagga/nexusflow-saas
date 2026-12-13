/*
 * Auth-related paths in one place, shared by the proxy, server actions and
 * pages. Pure module (no server or client APIs) so it can run anywhere and
 * be unit tested.
 */
export const authRoutes = {
  login: "/login",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  verifyEmail: "/verify-email",
  confirm: "/auth/confirm",
  error: "/auth/error",
  /** First-run "create your workspace" page; also used to add another workspace. */
  onboarding: "/onboarding",
  /** Where signed-in users land. Resolves their workspace (see src/app/app/route.ts). */
  afterSignIn: "/app",
} as const;

/** Paths that require a session. Checked optimistically by the proxy. */
const PROTECTED_PREFIXES = ["/app", "/w", "/onboarding"] as const;

/** Pages a signed-in user has no reason to see; they are sent on to the app. */
const GUEST_ONLY_PATHS = [authRoutes.login, authRoutes.signup] as const;

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

export function isGuestOnlyPath(pathname: string): boolean {
  return GUEST_ONLY_PATHS.some((path) => pathname === path);
}

/**
 * Turns an untrusted `next` value (from a query string or an email link) into
 * a same-site path, so it can never send someone to another origin
 * (an "open redirect"). Anything suspicious falls back to `fallback`.
 */
export function safeRedirectPath(
  next: string | null | undefined,
  fallback: string = authRoutes.afterSignIn,
): string {
  if (!next) return fallback;

  // Email templates may pass an absolute URL ({{ .RedirectTo }}). Keep only
  // its path, and only if it points at this site.
  let candidate = next.trim();
  if (/^https?:\/\//i.test(candidate)) {
    try {
      const parsed = new URL(candidate);
      const site = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
      if (parsed.origin !== site.origin) return fallback;
      candidate = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
      return fallback;
    }
  }

  // Must be a single-slash absolute path: rejects "//evil.com", "/\evil.com",
  // "javascript:…" and relative paths.
  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\")) {
    return fallback;
  }

  // Never bounce back into an auth page after signing in.
  const pathname = candidate.split(/[?#]/, 1)[0];
  if (isGuestOnlyPath(pathname) || pathname.startsWith("/auth/")) return fallback;

  return candidate;
}
