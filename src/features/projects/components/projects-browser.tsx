"use client";

import { Archive, FolderKanban, LayoutGrid, List, Search, SearchX } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDeferredValue, useState, type ReactNode } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { AvatarStack } from "@/components/shared/person-avatar";
import { ProgressBar } from "@/components/shared/progress-bar";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { workspaceHref } from "@/config/navigation";
import { useToday } from "@/hooks/use-today";
import { formatDate, formatDateRange } from "@/lib/format/date";
import { displayName } from "@/lib/format/display-name";
import { cn } from "@/lib/utils";
import type { TaskProgress } from "@/features/tasks/types";
import type { Project } from "../types";
import { ProjectActionsMenu } from "./project-actions-menu";
import { ProjectIcon } from "./project-icon";
import { ProjectStatusBadge } from "./project-status-badge";

type View = "grid" | "list";
type Show = "active" | "archived";

type ProjectsBrowserProps = {
  projects: Project[];
  workspaceSlug: string;
  currentUserId: string;
  /** The "New project" button, or null when the viewer can't create projects. */
  createAction: ReactNode;
  /** Task counts per project id. Missing means no tasks. */
  progress: Record<string, TaskProgress>;
};

/**
 * Projects with search, Active/Archived tabs and a grid/list toggle. The tab
 * and view live in the URL, so a link or a reload keeps them.
 */
export function ProjectsBrowser({
  projects,
  workspaceSlug,
  currentUserId,
  createAction,
  progress,
}: ProjectsBrowserProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view: View = searchParams.get("view") === "list" ? "list" : "grid";
  const show: Show = searchParams.get("show") === "archived" ? "archived" : "active";
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  function setParam(key: string, value: string, fallback: string) {
    const params = new URLSearchParams(searchParams);
    if (value === fallback) params.delete(key);
    else params.set(key, value);
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  }

  const active = projects.filter((project) => project.archivedAt === null);
  const archived = projects.filter((project) => project.archivedAt !== null);
  const inTab = show === "archived" ? archived : active;
  const visible = deferredQuery
    ? inTab.filter((project) =>
        `${project.name} ${project.description}`.toLowerCase().includes(deferredQuery),
      )
    : inTab;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Show" className="flex items-center gap-1 rounded-lg border bg-surface p-0.5">
          <TabButton selected={show === "active"} onClick={() => setParam("show", "active", "active")} count={active.length}>
            Active
          </TabButton>
          <TabButton
            selected={show === "archived"}
            onClick={() => setParam("show", "archived", "active")}
            count={archived.length}
          >
            Archived
          </TabButton>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle" />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search projects"
              aria-label="Search projects"
              className="pl-8"
            />
          </div>
          <ToggleGroup
            type="single"
            variant="outline"
            value={view}
            onValueChange={(value) => value && setParam("view", value, "grid")}
            aria-label="Layout"
          >
            <ToggleGroupItem value="grid" aria-label="Grid view">
              <LayoutGrid className="size-4" />
            </ToggleGroupItem>
            <ToggleGroupItem value="list" aria-label="List view">
              <List className="size-4" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-lg border border-dashed">
          {deferredQuery ? (
            <EmptyState
              icon={SearchX}
              title="No matching projects"
              description={`Nothing in ${show} projects matches “${query.trim()}”.`}
            />
          ) : show === "archived" ? (
            <EmptyState
              icon={Archive}
              title="No archived projects"
              description="Archive a finished project to tidy up the list. You can restore it at any time."
            />
          ) : (
            <EmptyState
              icon={FolderKanban}
              title="No projects yet"
              description={
                createAction
                  ? "Create a project to organise work, add your team and track deadlines."
                  : "When someone adds you to a project, it shows up here."
              }
              action={createAction}
            />
          )}
        </div>
      ) : view === "grid" ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((project) => (
            <li key={project.id}>
              <ProjectCard
                project={project}
                workspaceSlug={workspaceSlug}
                currentUserId={currentUserId}
                progress={progress[project.id]}
              />
            </li>
          ))}
        </ul>
      ) : (
        <ProjectsTable
          projects={visible}
          workspaceSlug={workspaceSlug}
          currentUserId={currentUserId}
          progress={progress}
        />
      )}
    </div>
  );
}

function TabButton({
  selected,
  onClick,
  count,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  count: number;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium outline-none transition-colors",
        "focus-visible:ring-2 focus-visible:ring-ring",
        selected ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
      <span className="text-xs text-subtle tabular-nums">{count}</span>
    </button>
  );
}

/** Due date text, red when overdue (decided in the browser: "today" depends on the user's time zone). */
function DueDate({ project, className }: { project: Project; className?: string }) {
  const today = useToday();
  if (!project.dueDate) return <span className={cn("text-subtle", className)}>No due date</span>;
  const overdue =
    today !== null && project.dueDate < today && project.status !== "completed" && project.archivedAt === null;
  return (
    <span className={cn(overdue ? "text-danger" : "text-muted-foreground", className)}>
      {overdue ? "Overdue · " : "Due "}
      {formatDate(project.dueDate, today ? Number(today.slice(0, 4)) : undefined)}
    </span>
  );
}

function ProjectProgress({ progress, compact }: { progress: TaskProgress | undefined; compact?: boolean }) {
  if (!progress || progress.total === 0) {
    return <p className="text-xs text-subtle">{compact ? "—" : "No tasks yet"}</p>;
  }
  return (
    <div className="flex flex-col gap-1.5">
      {compact ? null : (
        <p className="text-xs text-muted-foreground">
          {progress.done} of {progress.total} tasks done
        </p>
      )}
      <ProgressBar done={progress.done} total={progress.total} />
    </div>
  );
}

function ProjectCard({
  project,
  workspaceSlug,
  currentUserId,
  progress,
}: {
  project: Project;
  workspaceSlug: string;
  currentUserId: string;
  progress: TaskProgress | undefined;
}) {
  const href = workspaceHref(workspaceSlug, `projects/${project.id}`);
  return (
    <article className="group relative flex h-full flex-col gap-4 rounded-lg border bg-surface p-4 transition-colors hover:border-border-strong has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring">
      <div className="flex items-start gap-3">
        <ProjectIcon name={project.name} color={project.color} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-medium">
            {/* Stretched link: the whole card is clickable, the menu stays separate. */}
            <Link href={href} className="outline-none after:absolute after:inset-0 after:rounded-lg">
              {project.name}
            </Link>
          </h3>
          <p className="mt-0.5 line-clamp-2 min-h-[2lh] text-[13px] text-muted-foreground">
            {project.description || <span className="text-subtle">No description</span>}
          </p>
        </div>
        <div className="relative z-10 -mt-1 -mr-1">
          <ProjectActionsMenu project={project} currentUserId={currentUserId} />
        </div>
      </div>

      <ProjectProgress progress={progress} />

      <div className="mt-auto flex items-center justify-between gap-3 border-t pt-3">
        <div className="flex min-w-0 items-center gap-2 text-xs">
          <ProjectStatusBadge status={project.status} archived={project.archivedAt !== null} />
          <DueDate project={project} className="truncate" />
        </div>
        <div className="relative z-10">
          <AvatarStack people={project.members} />
        </div>
      </div>
    </article>
  );
}

function ProjectsTable({
  projects,
  workspaceSlug,
  currentUserId,
  progress,
}: {
  projects: Project[];
  workspaceSlug: string;
  currentUserId: string;
  progress: Record<string, TaskProgress>;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-surface">
      <table className="w-full min-w-[720px] text-left text-[13px]">
        <thead className="border-b text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-medium">Project</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Progress</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Lead</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Members</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Timeline</th>
            <th scope="col" className="w-12 px-3 py-2.5">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {projects.map((project) => {
            const lead = project.members.find((member) => member.role === "lead");
            return (
              <tr
                key={project.id}
                className="relative transition-colors hover:bg-accent/40 has-[a:focus-visible]:bg-accent/40"
              >
                <td className="max-w-80 px-4 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <ProjectIcon name={project.name} color={project.color} size="sm" />
                    <Link
                      href={workspaceHref(workspaceSlug, `projects/${project.id}`)}
                      className="truncate font-medium outline-none after:absolute after:inset-0"
                    >
                      {project.name}
                    </Link>
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <ProjectStatusBadge status={project.status} archived={project.archivedAt !== null} />
                </td>
                <td className="w-44 px-3 py-2.5">
                  <ProjectProgress progress={progress[project.id]} compact />
                </td>
                <td className="px-3 py-2.5 text-muted-foreground">{lead ? displayName(lead) : "—"}</td>
                <td className="px-3 py-2.5">
                  <div className="relative z-10 w-fit">
                    <AvatarStack people={project.members} max={3} />
                  </div>
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  {project.startDate && project.dueDate ? (
                    <span className="text-muted-foreground">{formatDateRange(project.startDate, project.dueDate)}</span>
                  ) : (
                    <DueDate project={project} />
                  )}
                </td>
                <td className="px-3 py-2.5 text-right">
                  <div className="relative z-10 inline-flex">
                    <ProjectActionsMenu project={project} currentUserId={currentUserId} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
