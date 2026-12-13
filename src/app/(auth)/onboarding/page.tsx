import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";
import { AuthFooter, AuthFormSkeleton, AuthHeading } from "@/features/auth/components/auth-page";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { CreateWorkspaceForm } from "@/features/workspaces/components/create-workspace-form";
import { listMyWorkspaces } from "@/features/workspaces/queries";
import { authRoutes } from "@/lib/auth/routes";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Create a workspace" };

/*
 * First stop after sign-up (no workspaces yet), and the "Create workspace"
 * destination from the workspace switcher.
 */
export default function OnboardingPage() {
  return (
    <Suspense fallback={<AuthFormSkeleton />}>
      <Onboarding />
    </Suspense>
  );
}

async function Onboarding() {
  const [user, workspaces] = await Promise.all([requireUser(), listMyWorkspaces()]);
  const isFirst = workspaces.length === 0;

  return (
    <>
      <AuthHeading
        title={isFirst ? "Create your workspace" : "Create another workspace"}
        description={
          isFirst
            ? "A workspace is your team's home: its projects, tasks and people live here. You can invite teammates next."
            : "Each workspace keeps its own projects, tasks and members, separate from the others."
        }
      />
      <CreateWorkspaceForm urlPrefix={`${new URL(siteConfig.url).host}/w/`} />
      <AuthFooter>
        {isFirst ? (
          <span className="flex flex-wrap items-center gap-x-1.5">
            Signed in as <span className="text-foreground">{user.email}</span>
            <span aria-hidden="true">·</span>
            <SignOutButton />
          </span>
        ) : (
          <Link href={authRoutes.afterSignIn}>Back to your workspace</Link>
        )}
      </AuthFooter>
    </>
  );
}
