import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";
import { SettingsPageHeading } from "@/features/settings/components/settings-card";
import { SettingsCardSkeleton } from "@/features/settings/components/settings-skeleton";
import { DeleteWorkspaceCard } from "@/features/workspaces/components/delete-workspace-card";
import { WorkspaceNameForm } from "@/features/workspaces/components/workspace-name-form";
import { WorkspaceUrlForm } from "@/features/workspaces/components/workspace-url-form";
import { getWorkspaceBySlug } from "@/features/workspaces/queries";
import { can, roleLabels } from "@/features/workspaces/roles";

export const metadata: Metadata = { title: "Workspace settings" };

export default function WorkspaceSettingsPage({
  params,
}: PageProps<"/w/[workspace]/settings/workspace">) {
  return (
    <Suspense fallback={<SettingsCardSkeleton count={3} />}>
      <WorkspaceSettings slug={params.then((p) => p.workspace)} />
    </Suspense>
  );
}

async function WorkspaceSettings({ slug }: { slug: Promise<string> }) {
  const workspace = await getWorkspaceBySlug(await slug);
  if (!workspace) notFound();
  const canEdit = can(workspace.role, "workspace:update");

  return (
    <>
      <SettingsPageHeading
        title="General"
        description={`Settings for ${workspace.name}. Your role here: ${roleLabels[workspace.role]}.`}
      />
      <WorkspaceNameForm workspaceId={workspace.id} name={workspace.name} canEdit={canEdit} />
      <WorkspaceUrlForm
        workspaceId={workspace.id}
        slug={workspace.slug}
        canEdit={canEdit}
        urlPrefix={workspaceUrlPrefix()}
      />
      <DeleteWorkspaceCard
        workspaceId={workspace.id}
        name={workspace.name}
        canDelete={can(workspace.role, "workspace:delete")}
      />
    </>
  );
}

/** "nexusflow.app/w/" in production, "localhost:3000/w/" locally. */
function workspaceUrlPrefix() {
  return `${new URL(siteConfig.url).host}/w/`;
}
