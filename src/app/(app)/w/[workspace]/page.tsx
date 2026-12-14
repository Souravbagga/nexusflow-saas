import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  Activity,
  CalendarClock,
  ChartNoAxesColumn,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  FolderKanban,
  ListTodo,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Panel } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { workspaceHref } from "@/config/navigation";
import { StatTile } from "@/features/dashboard/components/stat-tile";
import { getMyProfile } from "@/features/profile/queries";
import { ProjectIcon } from "@/features/projects/components/project-icon";
import { ProjectStatusBadge } from "@/features/projects/components/project-status-badge";
import { listProjects } from "@/features/projects/queries";
import { getWorkspaceBySlug } from "@/features/workspaces/queries";
import { formatDate } from "@/lib/format/date";

export const metadata: Metadata = { title: "Dashboard" };

/*
 * The greeting and project figures are real. Task statistics stay null ("—")
 * until tasks exist. No fake numbers.
 */
export default function DashboardPage({ params }: PageProps<"/w/[workspace]">) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <Suspense fallback={<GreetingSkeleton />}>
        <Greeting slug={params.then((p) => p.workspace)} />
      </Suspense>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Suspense fallback={<StatTile label="Active projects" value={null} icon={FolderKanban} />}>
          <ActiveProjectsTile slug={params.then((p) => p.workspace)} />
        </Suspense>
        <StatTile label="Open tasks" value={null} icon={CircleDashed} />
        <StatTile label="Completed" value={null} icon={CircleCheck} hint="this week" />
        <StatTile label="Overdue" value={null} icon={CircleAlert} tone="danger" />
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Panel
          title="Weekly activity"
          description="Tasks created vs. completed, last 7 days"
          className="lg:col-span-2"
        >
          <EmptyState
            size="sm"
            icon={ChartNoAxesColumn}
            title="No activity yet"
            description="Once your team starts moving tasks, a daily breakdown appears here."
          />
        </Panel>
        <Panel title="Upcoming deadlines" description="Next 14 days">
          <EmptyState
            size="sm"
            icon={CalendarClock}
            title="Nothing due soon"
            description="Tasks with due dates will be listed here."
          />
        </Panel>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Panel title="My tasks" description="Assigned to you" className="lg:col-span-2">
          <EmptyState
            size="sm"
            icon={ListTodo}
            title="No tasks assigned to you"
            description="When someone assigns you a task, it shows up here."
          />
        </Panel>
        <Panel title="Recent activity">
          <EmptyState
            size="sm"
            icon={Activity}
            title="It’s quiet in here"
            description="Updates from your projects will stream into this feed."
          />
        </Panel>
      </div>

      <Suspense fallback={<Skeleton className="h-48 rounded-lg" />}>
        <ActiveProjectsPanel slug={params.then((p) => p.workspace)} />
      </Suspense>
    </div>
  );
}

async function activeProjects(slug: Promise<string>) {
  const workspace = await getWorkspaceBySlug(await slug);
  if (!workspace) return { workspace: null, projects: [] };
  const projects = await listProjects(workspace);
  return { workspace, projects: projects.filter((project) => project.archivedAt === null) };
}

async function ActiveProjectsTile({ slug }: { slug: Promise<string> }) {
  const { projects } = await activeProjects(slug);
  return <StatTile label="Active projects" value={projects.length} icon={FolderKanban} />;
}

async function ActiveProjectsPanel({ slug }: { slug: Promise<string> }) {
  const { workspace, projects } = await activeProjects(slug);
  const projectsHref = workspace ? workspaceHref(workspace.slug, "projects") : "#";

  return (
    <Panel
      title="Projects"
      description="Recently updated. Progress bars appear once projects have tasks."
      actions={
        projects.length > 0 ? (
          <Link href={projectsHref} className="text-xs text-muted-foreground hover:text-foreground">
            View all
          </Link>
        ) : null
      }
    >
      {projects.length === 0 ? (
        <EmptyState
          size="sm"
          icon={FolderKanban}
          title="No projects yet"
          description="Create a project to organise work and track deadlines."
          action={
            <Button asChild variant="outline" size="sm">
              <Link href={projectsHref}>Go to projects</Link>
            </Button>
          }
        />
      ) : (
        <ul className="divide-y">
          {projects.slice(0, 5).map((project) => (
            <li key={project.id}>
              <Link
                href={workspaceHref(workspace!.slug, `projects/${project.id}`)}
                className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent/40"
              >
                <ProjectIcon name={project.name} color={project.color} size="sm" />
                <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{project.name}</span>
                <ProjectStatusBadge status={project.status} />
                <span className="hidden w-28 text-right text-xs text-muted-foreground sm:block">
                  {project.dueDate ? `Due ${formatDate(project.dueDate)}` : "No due date"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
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
