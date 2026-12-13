import type { NextRequest } from "next/server";
import { authRoutes, isGuestOnlyPath, isProtectedPath } from "@/lib/auth/routes";
import { redirectWithSession, updateSession } from "@/lib/supabase/proxy";

/*
 * Runs before every matched request (Next.js 16 renamed `middleware` to `proxy`).
 *
 * 1. Refreshes the Supabase session so Server Components always see a
 *    valid token.
 * 2. Sends signed-out visitors away from app routes, and signed-in users
 *    away from /login and /signup.
 *
 * This is a fast, optimistic check for good UX. It is NOT the security
 * boundary: pages re-check the user through the data access layer
 * (src/lib/auth/session.ts), and the database enforces Row Level Security.
 */
export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  if (!userId && isProtectedPath(pathname)) {
    const loginUrl = new URL(authRoutes.login, request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return redirectWithSession(response, loginUrl);
  }

  if (userId && isGuestOnlyPath(pathname)) {
    return redirectWithSession(response, new URL(authRoutes.afterSignIn, request.url));
  }

  return response;
}

export const config = {
  matcher: [
    // Everything except Next.js internals and static files.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
