import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { listWorkspacePeople } from "@/features/projects/queries";
import { MyTasksView } from "@/features/tasks/components/my-tasks-view";
import { listLabels, listMyTasks } from "@/features/tasks/queries";
import { getWorkspaceBySlug } from "@/features/workspaces/queries";

export const metadata: Metadata = { title: "My tasks" };

export default function MyTasksPage({ params }: PageProps<"/w/[workspace]/my-tasks">) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <PageHeader title="My tasks" description="Everything assigned to you, by due date." />
      <Suspense fallback={<MyTasksSkeleton />}>
        <MyTasks slug={params.then((p) => p.workspace)} />
      </Suspense>
    </div>
  );
}

async function MyTasks({ slug }: { slug: Promise<string> }) {
  const workspace = await getWorkspaceBySlug(await slug);
  if (!workspace) notFound();
  const [tasks, people, labels] = await Promise.all([
    listMyTasks(workspace.id),
    listWorkspacePeople(workspace.id),
    listLabels(workspace.id),
  ]);
  return <MyTasksView tasks={tasks} people={people} labels={labels} workspaceSlug={workspace.slug} />;
}

function MyTasksSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading your tasks">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-80 w-full rounded-lg" />
    </div>
  );
}
