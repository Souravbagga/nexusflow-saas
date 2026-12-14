"use client";

import { UserMinus, Users } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel } from "@/components/shared/panel";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { roleLabels } from "@/features/workspaces/roles";
import { useActionToast } from "@/hooks/use-action-toast";
import { displayName } from "@/lib/format/display-name";
import { addProjectMembers, removeProjectMember, setProjectMemberRole } from "../actions";
import { projectRoleLabels, type ProjectRole } from "../constants";
import { canLeadProject } from "../permissions";
import type { Person, Project } from "../types";
import { MemberPicker } from "./member-picker";

/**
 * Who is in the project. Managers can add people from the workspace, change
 * roles and remove people. Everyone else sees the list.
 */
export function ProjectMembersPanel({
  project,
  people,
  currentUserId,
}: {
  project: Project;
  /** Everyone in the workspace (for adding). */
  people: Person[];
  currentUserId: string;
}) {
  const { isPending, run } = useActionToast();
  const [toAdd, setToAdd] = useState<string[]>([]);
  const memberIds = new Set(project.members.map((member) => member.id));
  const addable = people.filter((person) => !memberIds.has(person.id));

  return (
    <Panel
      title="Members"
      description={`${project.members.length} ${project.members.length === 1 ? "person" : "people"}`}
    >
      {project.canManage ? (
        <div className="flex flex-col gap-2 border-b p-3 sm:flex-row">
          <div className="min-w-0 flex-1">
            <MemberPicker
              people={addable}
              value={toAdd}
              onChange={setToAdd}
              placeholder="Add people from the workspace"
              emptyLabel="Everyone in the workspace is already a member"
              disabled={isPending}
            />
          </div>
          <Button
            type="button"
            disabled={toAdd.length === 0 || isPending}
            onClick={() => run(() => addProjectMembers(project.id, toAdd), { onSuccess: () => setToAdd([]) })}
          >
            Add{toAdd.length > 1 ? ` ${toAdd.length}` : ""}
          </Button>
        </div>
      ) : null}

      {project.members.length === 0 ? (
        <EmptyState
          size="sm"
          icon={Users}
          title="No members"
          description="Owners and admins can still see this project."
        />
      ) : (
        <ul className="divide-y">
          {project.members.map((member) => {
            const isMe = member.id === currentUserId;
            return (
              <li key={member.id} className="flex items-center gap-3 px-4 py-2.5">
                <PersonAvatar person={member} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">
                    {displayName(member)}
                    {isMe ? <span className="font-normal text-subtle"> (you)</span> : null}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {member.email} · {roleLabels[member.workspaceRole]} in workspace
                  </p>
                </div>

                {project.canManage ? (
                  <>
                    <Select
                      value={member.role}
                      disabled={isPending}
                      onValueChange={(role) =>
                        run(() => setProjectMemberRole(project.id, member.id, role as ProjectRole))
                      }
                    >
                      <SelectTrigger size="sm" className="w-28" aria-label={`Project role for ${displayName(member)}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent align="end">
                        <SelectItem value="lead" disabled={!canLeadProject(member.workspaceRole)}>
                          {projectRoleLabels.lead}
                        </SelectItem>
                        <SelectItem value="member">{projectRoleLabels.member}</SelectItem>
                      </SelectContent>
                    </Select>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={isPending}
                          aria-label={`Remove ${displayName(member)} from the project`}
                          onClick={() => run(() => removeProjectMember(project.id, member.id))}
                        >
                          <UserMinus className="size-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Remove from project</TooltipContent>
                    </Tooltip>
                  </>
                ) : (
                  <span className="rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground">
                    {projectRoleLabels[member.role]}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {project.canManage ? (
        <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
          Leads manage the project. Only owners, admins and managers can be leads.
        </p>
      ) : null}
    </Panel>
  );
}
