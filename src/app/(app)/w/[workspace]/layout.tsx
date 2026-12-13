import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { HeaderSkeleton, SidebarSkeleton } from "@/components/layout/shell-skeletons";
import { getMyProfile } from "@/features/profile/queries";
import { getWorkspaceBySlug, listMyWorkspaces } from "@/features/workspaces/queries";

/*
 * Application shell for one workspace.
 *
 * `params` and the session are request data, so with Cache Components every
 * part that reads them sits behind its own <Suspense> boundary. The frame
 * (main column, offsets) stays in the static shell and paints instantly.
 *
 * Access: the proxy redirects signed-out visitors (optimistic), the queries
 * below re-verify the session, and RLS only returns workspaces the user is a
 * member of. A slug that isn't yours is a 404, the same as one that doesn't
 * exist, so other companies' workspace URLs can't be discovered.
 */
export default function WorkspaceLayout({
  children,
  params,
}: LayoutProps<"/w/[workspace]">) {
  const slug = params.then((p) => p.workspace);

  return (
    <div className="min-h-dvh">
      <Suspense fallback={<SidebarSkeleton />}>
        <Sidebar slug={slug} />
      </Suspense>

      <div className="flex min-h-dvh flex-col transition-[padding] duration-200 ease-out-quart md:pl-sidebar md:sidebar-collapsed:pl-sidebar-collapsed">
        <Suspense fallback={<HeaderSkeleton />}>
          <Header slug={slug} />
        </Suspense>
        <main id="main" className="flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}

async function resolveWorkspace(slug: Promise<string>) {
  const [workspace, workspaces] = await Promise.all([
    slug.then(getWorkspaceBySlug),
    listMyWorkspaces(),
  ]);
  if (!workspace) notFound();
  return { workspace, workspaces };
}

async function Sidebar({ slug }: { slug: Promise<string> }) {
  const { workspace, workspaces } = await resolveWorkspace(slug);
  return <AppSidebar workspace={workspace.slug} workspaces={workspaces} />;
}

async function Header({ slug }: { slug: Promise<string> }) {
  const [{ workspace, workspaces }, profile] = await Promise.all([
    resolveWorkspace(slug),
    getMyProfile(),
  ]);
  return (
    <AppHeader
      workspace={workspace.slug}
      workspaces={workspaces}
      user={{ name: profile.fullName || null, email: profile.email }}
    />
  );
}
