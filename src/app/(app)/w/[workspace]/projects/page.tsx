import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { ProjectFormDialog } from "@/features/projects/components/project-form-dialog";
import { ProjectsBrowser } from "@/features/projects/components/projects-browser";
import { ProjectsSkeleton } from "@/features/projects/components/projects-skeleton";
import { canCreateProject } from "@/features/projects/permissions";
import { listProjects, listWorkspacePeople } from "@/features/projects/queries";
import { getTaskProgress } from "@/features/tasks/queries";
import { getWorkspaceBySlug } from "@/features/workspaces/queries";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage({ params }: PageProps<"/w/[workspace]/projects">) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <Suspense fallback={<ProjectsSkeleton />}>
        <Projects slug={params.then((p) => p.workspace)} />
      </Suspense>
    </div>
  );
}

async function Projects({ slug }: { slug: Promise<string> }) {
  const workspace = await getWorkspaceBySlug(await slug);
  if (!workspace) notFound();
  const canCreate = canCreateProject(workspace.role);

  const [user, projects, people, progress] = await Promise.all([
    requireUser(),
    listProjects(workspace),
    canCreate ? listWorkspacePeople(workspace.id) : Promise.resolve([]),
    getTaskProgress(workspace.id),
  ]);

  const createAction = canCreate ? (
    <ProjectFormDialog
      mode="create"
      workspaceId={workspace.id}
      // The creator is added as lead automatically.
      people={people.filter((person) => person.id !== user.id)}
      trigger={
        <Button>
          <Plus />
          New project
        </Button>
      }
    />
  ) : null;

  return (
    <>
      <PageHeader
        title="Projects"
        description={
          workspace.role === "owner" || workspace.role === "admin"
            ? `Every project in ${workspace.name}.`
            : `Projects you're a member of in ${workspace.name}.`
        }
        actions={createAction}
      />
      <ProjectsBrowser
        projects={projects}
        workspaceSlug={workspace.slug}
        currentUserId={user.id}
        createAction={createAction}
        progress={Object.fromEntries(progress)}
      />
    </>
  );
}
