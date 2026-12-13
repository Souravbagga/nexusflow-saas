"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { TriangleAlert } from "lucide-react";
import { useForm } from "react-hook-form";
import { FormFeedback } from "@/components/forms/form-feedback";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { errorOnly, FooterStatus } from "@/features/settings/components/footer-status";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { useActionSubmit } from "@/hooks/use-action-submit";
import { changeWorkspaceUrl } from "../actions";
import { workspaceUrlSchema, type WorkspaceUrlInput } from "../schemas";

type Props = {
  workspaceId: string;
  slug: string;
  canEdit: boolean;
  /** Host shown before the slug, e.g. "nexusflow.app/w/". */
  urlPrefix: string;
};

export function WorkspaceUrlForm({ workspaceId, slug, canEdit, urlPrefix }: Props) {
  const form = useForm<WorkspaceUrlInput>({
    resolver: zodResolver(workspaceUrlSchema),
    defaultValues: { slug },
  });
  const { errors, isDirty } = form.formState;
  const { isPending, feedback, submit } = useActionSubmit(form.setError);

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => submit(() => changeWorkspaceUrl(workspaceId, values)))}
    >
      <SettingsCard
        title="Workspace URL"
        description="The address of this workspace. Lowercase letters, numbers and hyphens."
        footerNote={
          <FooterStatus
            feedback={feedback}
            note={
              canEdit ? (
                <span className="inline-flex items-center gap-1.5">
                  <TriangleAlert className="size-3.5 text-warning" />
                  Old links and bookmarks stop working after a change.
                </span>
              ) : (
                "Only owners and admins can change this."
              )
            }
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
            label="Workspace URL"
            hideLabel
            inputPrefix={urlPrefix}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            disabled={!canEdit}
            error={errors.slug?.message}
            {...form.register("slug")}
          />
        </div>
      </SettingsCard>
    </form>
  );
}
