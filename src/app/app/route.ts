import { NextResponse, type NextRequest } from "next/server";
import { workspaceHref } from "@/config/navigation";
import { getMyProfile } from "@/features/profile/queries";
import { listMyWorkspaces } from "@/features/workspaces/queries";
import { authRoutes } from "@/lib/auth/routes";
import { getCurrentUser } from "@/lib/auth/session";

/*
 * Post-sign-in entry point: picks the workspace a user lands in.
 *   1. the workspace they used last, if they are still a member
 *   2. otherwise their oldest membership
 *   3. no memberships yet → onboarding (create a workspace)
 */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL(authRoutes.login, request.url));
  }

  const [profile, workspaces] = await Promise.all([getMyProfile(), listMyWorkspaces()]);
  if (workspaces.length === 0) {
    return NextResponse.redirect(new URL(authRoutes.onboarding, request.url));
  }

  const target =
    workspaces.find((workspace) => workspace.id === profile.lastWorkspaceId) ?? workspaces[0];
  return NextResponse.redirect(new URL(workspaceHref(target.slug), request.url));
}
