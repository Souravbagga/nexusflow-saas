import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Archive, Plus } from "lucide-react";
import { Panel } from "@/components/shared/panel";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { ProgressBar } from "@/components/shared/progress-bar";
import { Button } from "@/components/ui/button";
import { ProjectHeader } from "@/features/projects/components/project-header";
import { ProjectMembersPanel } from "@/features/projects/components/project-members-panel";
import { ProjectStatusBadge } from "@/features/projects/components/project-status-badge";
import { ProjectDetailSkeleton } from "@/features/projects/components/projects-skeleton";
import { getProject, listWorkspacePeople } from "@/features/projects/queries";
import { CreateTaskDialog } from "@/features/tasks/components/create-task-dialog";
import { ProjectTasksPanel } from "@/features/tasks/components/project-tasks-panel";
import { canManageLabels } from "@/features/tasks/permissions";
import { listLabels, listProjectTasks } from "@/features/tasks/queries";
import { getWorkspaceBySlug } from "@/features/workspaces/queries";
import { requireUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/format/date";
import { displayName } from "@/lib/format/display-name";

type Props = PageProps<"/w/[workspace]/projects/[projectId]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { workspace: slug, projectId } = await params;
  const workspace = await getWorkspaceBySlug(slug);
  const project = workspace ? await getProject(workspace, projectId) : null;
  return { title: project?.name ?? "Project" };
}

export default function ProjectPage({ params }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <Suspense fallback={<ProjectDetailSkeleton />}>
        <ProjectDetail params={params} />
      </Suspense>
    </div>
  );
}

async function ProjectDetail({ params }: { params: Props["params"] }) {
  const { workspace: slug, projectId } = await params;
  const workspace = await getWorkspaceBySlug(slug);
  if (!workspace) notFound();

  const [user, project] = await Promise.all([requireUser(), getProject(workspace, projectId)]);
  if (!project) notFound();
  const [people, tasks, labels] = await Promise.all([
    project.canManage ? listWorkspacePeople(workspace.id) : Promise.resolve([]),
    listProjectTasks(project.id),
    listLabels(workspace.id),
  ]);
  const doneCount = tasks.filter((task) => task.status === "done").length;
  const lead = project.members.find((member) => member.role === "lead");
  const archived = project.archivedAt !== null;

  return (
    <>
      <ProjectHeader
        project={project}
        workspaceSlug={workspace.slug}
        currentUserId={user.id}
        active="overview"
      />

      <div className="grid gap-3 lg:grid-cols-3">
        <div className="flex flex-col gap-3 lg:col-span-2">
          <Panel title="About">
            <div className="px-4 py-3.5">
              {project.description ? (
                <p className="text-[13px] leading-relaxed whitespace-pre-line">{project.description}</p>
              ) : (
                <p className="text-[13px] text-subtle">
                  No description yet.{project.canManage ? " Use Edit to add one." : ""}
                </p>
              )}
            </div>
          </Panel>

          <ProjectTasksPanel
            tasks={tasks}
            people={project.members}
            labels={labels}
            workspaceSlug={workspace.slug}
            addTaskAction={
              project.canManage && !archived ? (
                <CreateTaskDialog
                  projectId={project.id}
                  projectName={project.name}
                  members={project.members}
                  labels={labels}
                  labelWorkspaceId={canManageLabels(workspace.role) ? workspace.id : undefined}
                  trigger={
                    <Button size="sm" variant="outline">
                      <Plus />
                      Add task
                    </Button>
                  }
                />
              ) : null
            }
          />

          <ProjectMembersPanel project={project} people={people} currentUserId={user.id} />
        </div>

        <Panel title="Details" className="h-fit">
          <dl className="divide-y text-[13px]">
            <DetailRow label="Progress">
              {tasks.length === 0 ? (
                <span className="text-subtle">No tasks yet</span>
              ) : (
                <ProgressBar done={doneCount} total={tasks.length} className="w-36" />
              )}
            </DetailRow>
            <DetailRow label="Status">
              <ProjectStatusBadge status={project.status} archived={archived} />
            </DetailRow>
            <DetailRow label="Lead">
              {lead ? (
                <span className="flex items-center justify-end gap-2">
                  <PersonAvatar person={lead} size="sm" />
                  <span className="truncate">{displayName(lead)}</span>
                </span>
              ) : (
                <span className="text-subtle">No lead</span>
              )}
            </DetailRow>
            <DetailRow label="Start date">
              {project.startDate ? formatDate(project.startDate) : <span className="text-subtle">Not set</span>}
            </DetailRow>
            <DetailRow label="Due date">
              {project.dueDate ? formatDate(project.dueDate) : <span className="text-subtle">Not set</span>}
            </DetailRow>
            <DetailRow label="Created">{formatDate(project.createdAt.slice(0, 10))}</DetailRow>
            {archived ? (
              <DetailRow label="Archived">
                <span className="flex items-center justify-end gap-1.5">
                  <Archive className="size-3.5 text-subtle" />
                  {formatDate(project.archivedAt!.slice(0, 10))}
                </span>
              </DetailRow>
            ) : null}
          </dl>
        </Panel>
      </div>
    </>
  );
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 px-4 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  );
}
