"use client";

import { Archive, ArchiveRestore, Ellipsis, LogOut, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useActionToast } from "@/hooks/use-action-toast";
import { deleteProject, removeProjectMember, setProjectArchived } from "../actions";
import type { Project } from "../types";
import { ProjectFormDialog } from "./project-form-dialog";

type Dialog = "edit" | "delete" | "leave" | null;

/**
 * The "…" menu for a project. Offers only what the viewer is allowed to do;
 * the server and database check again.
 */
export function ProjectActionsMenu({
  project,
  currentUserId,
  triggerVariant = "ghost",
}: {
  project: Project;
  currentUserId: string;
  triggerVariant?: "ghost" | "outline";
}) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const { isPending, run } = useActionToast();
  const archived = project.archivedAt !== null;
  const canLeave = project.myRole !== null;

  if (!project.canManage && !canLeave) return null;

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant={triggerVariant}
            size="icon-sm"
            aria-label={`Actions for ${project.name}`}
            disabled={isPending}
          >
            <Ellipsis className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {project.canManage ? (
            <>
              <DropdownMenuItem onSelect={() => setDialog("edit")}>
                <Pencil />
                Edit details
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => run(() => setProjectArchived(project.id, !archived))}>
                {archived ? <ArchiveRestore /> : <Archive />}
                {archived ? "Restore" : "Archive"}
              </DropdownMenuItem>
            </>
          ) : null}
          {canLeave ? (
            <DropdownMenuItem onSelect={() => setDialog("leave")}>
              <LogOut />
              Leave project
            </DropdownMenuItem>
          ) : null}
          {project.canManage ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
                <Trash2 />
                Delete project
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      {project.canManage ? (
        <ProjectFormDialog
          mode="edit"
          project={project}
          open={dialog === "edit"}
          onOpenChange={(open) => setDialog(open ? "edit" : null)}
        />
      ) : null}

      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={(open) => setDialog(open ? "delete" : null)}
        title={`Delete “${project.name}”?`}
        description={
          archived
            ? "The project and everything in it is deleted for everyone. This can't be undone."
            : "The project and everything in it is deleted for everyone. This can't be undone. To keep it for reference, archive it instead."
        }
        confirmLabel="Delete project"
        pending={isPending}
        onConfirm={() => run(() => deleteProject(project.id))}
      />

      <ConfirmDialog
        open={dialog === "leave"}
        onOpenChange={(open) => setDialog(open ? "leave" : null)}
        title={`Leave “${project.name}”?`}
        description="You'll stop seeing this project unless someone adds you again."
        confirmLabel="Leave project"
        pending={isPending}
        onConfirm={() =>
          run(() => removeProjectMember(project.id, currentUserId), { onSuccess: () => setDialog(null) })
        }
      />
    </>
  );
}

function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  pending: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={(event) => {
              // Keep the dialog open until the action finishes.
              event.preventDefault();
              onConfirm();
            }}
          >
            {pending ? "Working…" : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
