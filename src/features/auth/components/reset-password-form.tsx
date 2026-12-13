"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormFeedback } from "@/components/forms/form-feedback";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { FieldGroup } from "@/components/ui/field";
import { useActionSubmit } from "@/hooks/use-action-submit";
import { updatePassword } from "../actions";
import { resetPasswordSchema, type ResetPasswordInput } from "../schemas";

export function ResetPasswordForm() {
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const { errors } = form.formState;
  const { isPending, feedback, submit } = useActionSubmit(form.setError);

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => submit(() => updatePassword(values)))}
      className="flex flex-col gap-5"
    >
      <FormFeedback feedback={feedback} />
      <FieldGroup className="gap-4">
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          autoFocus
          hint="At least 8 characters, with a letter and a number."
          error={errors.password?.message}
          {...form.register("password")}
        />
        <TextField
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...form.register("confirmPassword")}
        />
      </FieldGroup>
      <SubmitButton pending={isPending} pendingLabel="Saving…">
        Update password
      </SubmitButton>
    </form>
  );
}
