import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectHeader } from "@/features/projects/components/project-header";
import { getProject } from "@/features/projects/queries";
import { BoardSkeleton } from "@/features/tasks/components/board-skeleton";
import { KanbanBoard } from "@/features/tasks/components/kanban-board";
import { canManageLabels } from "@/features/tasks/permissions";
import { listLabels, listProjectTasks } from "@/features/tasks/queries";
import { getWorkspaceBySlug } from "@/features/workspaces/queries";
import { requireUser } from "@/lib/auth/session";

type Props = PageProps<"/w/[workspace]/projects/[projectId]/board">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { workspace: slug, projectId } = await params;
  const workspace = await getWorkspaceBySlug(slug);
  const project = workspace ? await getProject(workspace, projectId) : null;
  return { title: project ? `${project.name} · Board` : "Board" };
}

export default function ProjectBoardPage({ params }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-[96rem] flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <Suspense fallback={<BoardSkeleton />}>
        <Board params={params} />
      </Suspense>
    </div>
  );
}

async function Board({ params }: { params: Props["params"] }) {
  const { workspace: slug, projectId } = await params;
  const workspace = await getWorkspaceBySlug(slug);
  if (!workspace) notFound();

  const [user, project] = await Promise.all([requireUser(), getProject(workspace, projectId)]);
  if (!project) notFound();
  const [tasks, labels] = await Promise.all([listProjectTasks(project.id), listLabels(workspace.id)]);

  return (
    <>
      <ProjectHeader project={project} workspaceSlug={workspace.slug} currentUserId={user.id} active="board" />
      <KanbanBoard
        tasks={tasks}
        members={project.members}
        labels={labels}
        currentUserId={user.id}
        projectId={project.id}
        projectName={project.name}
        workspaceSlug={workspace.slug}
        canManage={project.canManage}
        archived={project.archivedAt !== null}
        labelWorkspaceId={canManageLabels(workspace.role) ? workspace.id : undefined}
      />
    </>
  );
}
