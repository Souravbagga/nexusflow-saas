"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FieldGroup } from "@/components/ui/field";
import { updatePassword } from "../actions";
import { useAuthSubmit } from "../hooks/use-auth-submit";
import { resetPasswordSchema, type ResetPasswordInput } from "../schemas";
import { FormFeedback } from "./form-feedback";
import { SubmitButton } from "./submit-button";
import { TextField } from "./text-field";

export function ResetPasswordForm() {
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const { errors } = form.formState;
  const { isPending, feedback, submit } = useAuthSubmit(form.setError);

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
