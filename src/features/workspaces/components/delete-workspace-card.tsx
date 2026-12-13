"use client";

import { LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import { FormFeedback } from "@/components/forms/form-feedback";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { useActionSubmit } from "@/hooks/use-action-submit";
import { deleteWorkspace } from "../actions";

type Props = { workspaceId: string; name: string; canDelete: boolean };

const noFieldErrors = () => {};

/**
 * Destructive action behind a typed confirmation: the button only enables
 * once the exact workspace name is typed. The server checks it again.
 */
export function DeleteWorkspaceCard({ workspaceId, name, canDelete }: Props) {
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const { isPending, feedback, submit } = useActionSubmit(noFieldErrors);
  const inputId = useId();
  const matches = confirmation.trim() === name;

  return (
    <SettingsCard
      tone="danger"
      title="Delete workspace"
      description="Permanently delete this workspace with all of its projects, tasks and member access. This can't be undone."
      footerNote={canDelete ? "Deletion is immediate for every member." : "Only the workspace owner can do this."}
      footerAction={
        <AlertDialog
          open={open}
          onOpenChange={(next) => {
            if (isPending) return;
            setOpen(next);
            if (!next) setConfirmation("");
          }}
        >
          <AlertDialogTrigger asChild>
            <Button variant="destructive" disabled={!canDelete}>
              Delete workspace
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (matches) submit(() => deleteWorkspace(workspaceId, confirmation));
              }}
              className="grid gap-4"
            >
              <AlertDialogHeader>
                <AlertDialogTitle>Delete “{name}”?</AlertDialogTitle>
                <AlertDialogDescription>
                  Everything in this workspace is deleted for everyone, immediately and permanently.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <FormFeedback feedback={feedback} />
              <div className="grid gap-1.5">
                <Label htmlFor={inputId} className="text-[13px] font-normal text-muted-foreground">
                  Type <span className="font-semibold text-foreground">{name}</span> to confirm
                </Label>
                <Input
                  id={inputId}
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  autoComplete="off"
                  autoFocus
                  className="h-9"
                />
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel type="button" disabled={isPending}>
                  Cancel
                </AlertDialogCancel>
                <Button type="submit" variant="destructive" disabled={!matches || isPending}>
                  {isPending ? <LoaderCircle className="animate-spin" /> : null}
                  {isPending ? "Deleting…" : "Delete permanently"}
                </Button>
              </AlertDialogFooter>
            </form>
          </AlertDialogContent>
        </AlertDialog>
      }
    />
  );
}
