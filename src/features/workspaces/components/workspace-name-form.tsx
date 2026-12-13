"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormFeedback } from "@/components/forms/form-feedback";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { errorOnly, FooterStatus } from "@/features/settings/components/footer-status";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { useActionSubmit } from "@/hooks/use-action-submit";
import { renameWorkspace } from "../actions";
import { renameWorkspaceSchema, type RenameWorkspaceInput } from "../schemas";

type Props = { workspaceId: string; name: string; canEdit: boolean };

export function WorkspaceNameForm({ workspaceId, name, canEdit }: Props) {
  const form = useForm<RenameWorkspaceInput>({
    resolver: zodResolver(renameWorkspaceSchema),
    defaultValues: { name },
  });
  const { errors, isDirty } = form.formState;
  const { isPending, feedback, submit } = useActionSubmit(form.setError);

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) =>
        submit(async () => {
          const result = await renameWorkspace(workspaceId, values);
          if (result.ok) form.reset(values);
          return result;
        }),
      )}
    >
      <SettingsCard
        title="Workspace name"
        description="Shown in the sidebar, in invitations and to everyone in the workspace."
        footerNote={
          <FooterStatus
            feedback={feedback}
            note={canEdit ? "Use 2 to 60 characters." : "Only owners and admins can change this."}
          />
        }
        footerAction={
          canEdit ? (
            <SubmitButton layout="inline" pending={isPending} pendingLabel="Saving…" disabled={!isDirty}>
              Save
            </SubmitButton>
          ) : undefined
        }
      >
        <FormFeedback feedback={errorOnly(feedback)} />
        <div className="max-w-sm">
          <TextField
            label="Workspace name"
            hideLabel
            autoComplete="organization"
            disabled={!canEdit}
            error={errors.name?.message}
            {...form.register("name")}
          />
        </div>
      </SettingsCard>
    </form>
  );
}
