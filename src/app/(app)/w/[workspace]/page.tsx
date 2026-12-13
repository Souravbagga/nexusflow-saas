import type { Metadata } from "next";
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
import { Skeleton } from "@/components/ui/skeleton";
import { StatTile } from "@/features/dashboard/components/stat-tile";
import { getMyProfile } from "@/features/profile/queries";
import { getWorkspaceBySlug } from "@/features/workspaces/queries";

export const metadata: Metadata = { title: "Dashboard" };

/*
 * The greeting is real (profile + workspace). Statistics stay null ("—")
 * until projects and tasks exist (Phases 4–5). No fake numbers.
 */
export default function DashboardPage({ params }: PageProps<"/w/[workspace]">) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <Suspense fallback={<GreetingSkeleton />}>
        <Greeting slug={params.then((p) => p.workspace)} />
      </Suspense>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Active projects" value={null} icon={FolderKanban} />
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

      <Panel title="Project progress" description="Completion across active projects">
        <EmptyState
          size="sm"
          icon={FolderKanban}
          title="No projects yet"
          description="Create a project to start tracking progress."
        />
      </Panel>
    </div>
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
