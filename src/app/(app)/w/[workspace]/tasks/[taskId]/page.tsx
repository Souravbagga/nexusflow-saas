import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { Panel } from "@/components/shared/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { workspaceHref } from "@/config/navigation";
import { getProject, listWorkspacePeople } from "@/features/projects/queries";
import { TaskComments } from "@/features/tasks/components/task-comments";
import { TaskDetailsEditor } from "@/features/tasks/components/task-details-editor";
import { TaskProperties } from "@/features/tasks/components/task-properties";
import { canManageLabels } from "@/features/tasks/permissions";
import { getTask, listLabels, listTaskComments } from "@/features/tasks/queries";
import { getWorkspaceBySlug } from "@/features/workspaces/queries";
import { requireUser } from "@/lib/auth/session";

type Props = PageProps<"/w/[workspace]/tasks/[taskId]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { workspace: slug, taskId } = await params;
  const workspace = await getWorkspaceBySlug(slug);
  const task = workspace ? await getTask(workspace.id, taskId) : null;
  return { title: task?.title ?? "Task" };
}

export default function TaskPage({ params }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <Suspense fallback={<TaskSkeleton />}>
        <TaskDetail params={params} />
      </Suspense>
    </div>
  );
}

async function TaskDetail({ params }: { params: Props["params"] }) {
  const { workspace: slug, taskId } = await params;
  const workspace = await getWorkspaceBySlug(slug);
  if (!workspace) notFound();

  const [user, task] = await Promise.all([requireUser(), getTask(workspace.id, taskId)]);
  if (!task) notFound();
  const [project, people, labels, comments] = await Promise.all([
    getProject(workspace, task.projectId),
    listWorkspacePeople(workspace.id),
    listLabels(workspace.id),
    listTaskComments(task.id),
  ]);
  if (!project) notFound();

  const projectHref = workspaceHref(workspace.slug, `projects/${project.id}`);
  const canManage = project.canManage && project.archivedAt === null;
  const canChangeStatus = canManage || (project.archivedAt === null && task.assigneeIds.includes(user.id));
  const currentUser = people.find((person) => person.id === user.id) ?? null;
  const creator = people.find((person) => person.id === task.createdBy) ?? null;

  return (
    <>
      <nav aria-label="Breadcrumb" className="-mb-2">
        <ol className="flex min-w-0 items-center gap-1 text-[13px] text-muted-foreground">
          <li>
            <Link href={workspaceHref(workspace.slug, "projects")} className="hover:text-foreground">
              Projects
            </Link>
          </li>
          <ChevronRight className="size-3.5 shrink-0 text-subtle" aria-hidden="true" />
          <li className="min-w-0">
            <Link href={projectHref} className="block truncate hover:text-foreground">
              {project.name}
            </Link>
          </li>
          <ChevronRight className="size-3.5 shrink-0 text-subtle" aria-hidden="true" />
          <li aria-current="page" className="min-w-0 truncate text-foreground">
            {task.title}
          </li>
        </ol>
      </nav>

      {project.archivedAt ? (
        <p className="rounded-lg border border-warning/30 bg-warning/5 px-4 py-2.5 text-[13px] text-muted-foreground">
          This task belongs to an archived project, so it’s read-only. Restore the project to make changes.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <TaskDetailsEditor
            // Remount after a save so the editor shows the saved values.
            key={task.updatedAt}
            taskId={task.id}
            title={task.title}
            description={task.description}
            canEdit={canManage}
            done={task.status === "done"}
          />
          <TaskComments
            taskId={task.id}
            comments={comments}
            people={people}
            currentUser={currentUser}
            canModerate={project.canManage}
          />
        </div>

        <Panel title="Properties" className="h-fit lg:sticky lg:top-6">
          <TaskProperties
            // Remount when the server's values change (after any save).
            key={`${task.updatedAt}|${task.assigneeIds.join()}|${task.labelIds.join()}`}
            task={task}
            project={{ name: project.name, color: project.color, href: projectHref }}
            members={project.members}
            labels={labels}
            creator={creator}
            canManage={canManage}
            canChangeStatus={canChangeStatus}
            labelWorkspaceId={canManage && canManageLabels(workspace.role) ? workspace.id : undefined}
          />
        </Panel>
      </div>
    </>
  );
}

function TaskSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading task">
      <Skeleton className="h-4 w-64" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
        <Skeleton className="h-80 rounded-lg" />
      </div>
    </div>
  );
}
