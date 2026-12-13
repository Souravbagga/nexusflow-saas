import { Suspense } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { HeaderSkeleton, SidebarSkeleton } from "@/components/layout/shell-skeletons";
import { requireUser } from "@/lib/auth/session";

/*
 * Application shell for one workspace.
 *
 * `params` is request data, so with Cache Components every part that reads it
 * sits behind its own <Suspense> boundary. The frame (main column, offsets)
 * stays in the static shell and paints instantly.
 *
 * Auth: the proxy already redirects signed-out visitors, but that check is
 * optimistic. The header re-verifies the session through the data access
 * layer (requireUser). In Phase 3 the same boundary also checks that the
 * user is a member of this workspace.
 */
export default function WorkspaceLayout({
  children,
  params,
}: LayoutProps<"/w/[workspace]">) {
  const workspace = params.then((p) => p.workspace);

  return (
    <div className="min-h-dvh">
      <Suspense fallback={<SidebarSkeleton />}>
        <Sidebar workspace={workspace} />
      </Suspense>

      <div className="flex min-h-dvh flex-col transition-[padding] duration-200 ease-out-quart md:pl-sidebar md:sidebar-collapsed:pl-sidebar-collapsed">
        <Suspense fallback={<HeaderSkeleton />}>
          <Header workspace={workspace} />
        </Suspense>
        <main id="main" className="flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}

async function Sidebar({ workspace }: { workspace: Promise<string> }) {
  return <AppSidebar workspace={await workspace} />;
}

async function Header({ workspace }: { workspace: Promise<string> }) {
  const [slug, user] = await Promise.all([workspace, requireUser()]);
  return <AppHeader workspace={slug} user={{ name: user.fullName, email: user.email }} />;
}
