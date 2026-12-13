"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormFeedback } from "@/components/forms/form-feedback";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { FieldGroup } from "@/components/ui/field";
import { useActionSubmit } from "@/hooks/use-action-submit";
import { createWorkspace } from "../actions";
import { slugify, workspaceFormSchema, type WorkspaceFormInput } from "../schemas";

/**
 * Onboarding form. The URL follows the name until the user edits the URL
 * themselves.
 */
export function CreateWorkspaceForm({ urlPrefix }: { urlPrefix: string }) {
  const form = useForm<WorkspaceFormInput>({
    resolver: zodResolver(workspaceFormSchema),
    defaultValues: { name: "", slug: "" },
  });
  const { errors } = form.formState;
  const { isPending, feedback, submit } = useActionSubmit(form.setError);

  const nameField = form.register("name", {
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      // setValue (without shouldDirty) leaves the slug "clean", so it keeps
      // following the name until the user types in the URL field themselves.
      if (!form.getFieldState("slug").isDirty) {
        form.setValue("slug", slugify(event.target.value), {
          shouldValidate: form.formState.isSubmitted,
        });
      }
    },
  });

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => submit(() => createWorkspace(values)))}
      className="flex flex-col gap-5"
    >
      <FormFeedback feedback={feedback} />
      <FieldGroup className="gap-4">
        <TextField
          label="Workspace name"
          placeholder="Acme Design"
          autoComplete="organization"
          autoFocus
          error={errors.name?.message}
          {...nameField}
        />
        <TextField
          label="Workspace URL"
          inputPrefix={urlPrefix}
          placeholder="acme-design"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          hint="Lowercase letters, numbers and hyphens. You can change it later."
          error={errors.slug?.message}
          {...form.register("slug")}
        />
      </FieldGroup>
      <SubmitButton pending={isPending} pendingLabel="Creating workspace…">
        Create workspace
      </SubmitButton>
    </form>
  );
}
