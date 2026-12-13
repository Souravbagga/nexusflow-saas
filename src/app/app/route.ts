import { NextResponse, type NextRequest } from "next/server";
import { authRoutes } from "@/lib/auth/routes";
import { getCurrentUser } from "@/lib/auth/session";

/*
 * Post-sign-in entry point: decides which workspace a user lands in.
 *
 * Workspaces don't exist in the database until Phase 3, so for now every
 * signed-in user goes to the preview workspace from Phase 1. Phase 3
 * replaces this with: last-used workspace → first membership → /onboarding.
 */
const PREVIEW_WORKSPACE = "acme";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL(authRoutes.login, request.url));
  }
  return NextResponse.redirect(new URL(`/w/${PREVIEW_WORKSPACE}`, request.url));
}
