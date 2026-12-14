import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Activity, ChartNoAxesColumn, CircleCheck, CircleDashed, FolderKanban, ListTodo } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Panel } from "@/components/shared/panel";
import { ProgressBar } from "@/components/shared/progress-bar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { workspaceHref } from "@/config/navigation";
import { OverdueTile, UpcomingDeadlines } from "@/features/dashboard/components/deadline-widgets";
import { StatTile } from "@/features/dashboard/components/stat-tile";
import { getMyProfile } from "@/features/profile/queries";
import { ProjectIcon } from "@/features/projects/components/project-icon";
import { listProjects, listWorkspacePeople } from "@/features/projects/queries";
import { TaskRow } from "@/features/tasks/components/task-row";
import {
  countCompletedThisWeek,
  getTaskProgress,
  listLabels,
  listMyTasks,
  listUpcomingTasks,
} from "@/features/tasks/queries";
import { getWorkspaceBySlug } from "@/features/workspaces/queries";

export const metadata: Metadata = { title: "Dashboard" };

/*
 * Every number here is real and limited to what the user may see (RLS).
 * Charts and the activity feed arrive in later phases; until then their
 * panels say so instead of showing made-up data.
 */
export default function DashboardPage({ params }: PageProps<"/w/[workspace]">) {
  const slug = params.then((p) => p.workspace);
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <Suspense fallback={<GreetingSkeleton />}>
        <Greeting slug={slug} />
      </Suspense>
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard slug={slug} />
      </Suspense>
    </div>
  );
}

async function Dashboard({ slug }: { slug: Promise<string> }) {
  const workspace = await getWorkspaceBySlug(await slug);
  if (!workspace) notFound();

  const [projects, progress, completedThisWeek, myTasks, upcoming, people, labels] = await Promise.all([
    listProjects(workspace),
    getTaskProgress(workspace.id),
    countCompletedThisWeek(workspace.id),
    listMyTasks(workspace.id),
    listUpcomingTasks(workspace.id),
    listWorkspacePeople(workspace.id),
    listLabels(workspace.id),
  ]);

  const activeProjects = projects.filter((project) => project.archivedAt === null);
  const openTasks = activeProjects.reduce((sum, project) => {
    const counts = progress.get(project.id);
    return sum + (counts ? counts.total - counts.done : 0);
  }, 0);
  const myOpen = myTasks.filter((task) => task.status !== "done");
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const labelsById = new Map(labels.map((label) => [label.id, label]));
  const href = (segment: string) => workspaceHref(workspace.slug, segment);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Active projects" value={activeProjects.length} icon={FolderKanban} />
        <StatTile label="Open tasks" value={openTasks} icon={CircleDashed} />
        <StatTile label="Completed" value={completedThisWeek} icon={CircleCheck} hint="last 7 days" />
        <OverdueTile dueDates={upcoming.map((task) => task.dueDate!)} />
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Panel
          title="My tasks"
          description={myOpen.length === 0 ? "Assigned to you" : `${myOpen.length} open, assigned to you`}
          className="lg:col-span-2"
          actions={
            myOpen.length > 0 ? (
              <Link href={href("my-tasks")} className="text-xs text-muted-foreground hover:text-foreground">
                View all
              </Link>
            ) : null
          }
        >
          {myOpen.length === 0 ? (
            <EmptyState
              size="sm"
              icon={ListTodo}
              title="No open tasks assigned to you"
              description="When someone assigns you a task, it shows up here."
            />
          ) : (
            <ul className="divide-y">
              {myOpen.slice(0, 6).map((task) => (
                <li key={task.id}>
                  <TaskRow task={task} href={href(`tasks/${task.id}`)} people={peopleById} labels={labelsById} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Upcoming deadlines" description="Next 14 days">
          <UpcomingDeadlines tasks={upcoming} workspaceSlug={workspace.slug} />
        </Panel>
      </div>

      <Panel
        title="Projects"
        description="Progress across active projects"
        actions={
          activeProjects.length > 0 ? (
            <Link href={href("projects")} className="text-xs text-muted-foreground hover:text-foreground">
              View all
            </Link>
          ) : null
        }
      >
        {activeProjects.length === 0 ? (
          <EmptyState
            size="sm"
            icon={FolderKanban}
            title="No projects yet"
            description="Create a project to organise work and track deadlines."
            action={
              <Button asChild variant="outline" size="sm">
                <Link href={href("projects")}>Go to projects</Link>
              </Button>
            }
          />
        ) : (
          <ul className="divide-y">
            {activeProjects.slice(0, 6).map((project) => {
              const counts = progress.get(project.id);
              return (
                <li key={project.id}>
                  <Link
                    href={href(`projects/${project.id}`)}
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent/40"
                  >
                    <ProjectIcon name={project.name} color={project.color} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{project.name}</span>
                    <span className="hidden w-24 text-right text-xs text-muted-foreground sm:block">
                      {counts ? `${counts.done}/${counts.total} tasks` : "No tasks"}
                    </span>
                    {counts && counts.total > 0 ? (
                      <ProgressBar done={counts.done} total={counts.total} className="w-32 sm:w-44" />
                    ) : (
                      <span className="w-32 text-right text-xs text-subtle sm:w-44">—</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <div className="grid gap-3 lg:grid-cols-3">
        <Panel title="Weekly activity" description="Tasks created vs. completed" className="lg:col-span-2">
          <EmptyState
            size="sm"
            icon={ChartNoAxesColumn}
            title="Charts are coming soon"
            description="A daily breakdown of created and completed tasks arrives with Reports."
          />
        </Panel>
        <Panel title="Recent activity">
          <EmptyState
            size="sm"
            icon={Activity}
            title="Activity feed is coming soon"
            description="Updates from your projects will stream in here."
          />
        </Panel>
      </div>
    </>
  );
}

async function Greeting({ slug }: { slug: Promise<string> }) {
  const [profile, workspace] = await Promise.all([getMyProfile(), slug.then(getWorkspaceBySlug)]);
  const firstName = profile.fullName.split(/\s+/)[0];

  return (
    <PageHeader
      title={firstName ? `Welcome back, ${firstName}` : "Welcome back"}
      description={`Here’s what’s happening across ${workspace?.name ?? "your workspace"}.`}
    />
  );
}

function GreetingSkeleton() {
  return (
    <div className="space-y-2" aria-hidden="true">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-4 w-72" />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-24 rounded-lg" />
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-lg lg:col-span-2" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
      <Skeleton className="h-48 rounded-lg" />
    </div>
  );
}
