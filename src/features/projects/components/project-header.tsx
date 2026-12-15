import Link from "next/link";
import { ChevronRight, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { workspaceHref } from "@/config/navigation";
import { displayName } from "@/lib/format/display-name";
import { cn } from "@/lib/utils";
import type { Project } from "../types";
import { ArchivedNotice } from "./archived-notice";
import { ProjectActionsMenu } from "./project-actions-menu";
import { ProjectFormDialog } from "./project-form-dialog";
import { ProjectIcon } from "./project-icon";
import { ProjectStatusBadge } from "./project-status-badge";

/** Breadcrumb, title, actions and the Overview / Board tabs shared by a project's pages. */
export function ProjectHeader({
  project,
  workspaceSlug,
  currentUserId,
  active,
}: {
  project: Project;
  workspaceSlug: string;
  currentUserId: string;
  active: "overview" | "board";
}) {
  const lead = project.members.find((member) => member.role === "lead");
  const archived = project.archivedAt !== null;
  const base = workspaceHref(workspaceSlug, `projects/${project.id}`);
  const tabs = [
    { id: "overview", label: "Overview", href: base },
    { id: "board", label: "Board", href: `${base}/board` },
  ] as const;

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="Breadcrumb" className="-mb-1">
        <ol className="flex items-center gap-1 text-[13px] text-muted-foreground">
          <li>
            <Link href={workspaceHref(workspaceSlug, "projects")} className="hover:text-foreground">
              Projects
            </Link>
          </li>
          <ChevronRight className="size-3.5 text-subtle" aria-hidden="true" />
          <li aria-current="page" className="truncate text-foreground">
            {project.name}
          </li>
        </ol>
      </nav>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <ProjectIcon name={project.name} color={project.color} size="lg" />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-semibold tracking-tight">{project.name}</h1>
              <ProjectStatusBadge status={project.status} archived={archived} />
            </div>
            <p className="text-[13px] text-muted-foreground">
              {project.members.length} {project.members.length === 1 ? "member" : "members"}
              {lead ? ` · Led by ${displayName(lead)}` : ""}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {project.canManage ? (
            <ProjectFormDialog
              mode="edit"
              project={project}
              trigger={
                <Button variant="outline">
                  <Pencil />
                  Edit
                </Button>
              }
            />
          ) : null}
          <ProjectActionsMenu project={project} currentUserId={currentUserId} triggerVariant="outline" />
        </div>
      </header>

      <nav aria-label="Project views" className="-mt-1 flex gap-4 border-b">
        {tabs.map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={active === tab.id ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-1 pb-2.5 text-[13px] font-medium transition-colors",
              active === tab.id
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {archived ? <ArchivedNotice projectId={project.id} canRestore={project.canManage} /> : null}
    </div>
  );
}
