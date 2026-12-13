"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormFeedback } from "@/components/forms/form-feedback";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { FieldGroup } from "@/components/ui/field";
import { useActionSubmit } from "@/hooks/use-action-submit";
import { requestPasswordReset } from "../actions";
import { forgotPasswordSchema, type ForgotPasswordInput } from "../schemas";

export function ForgotPasswordForm() {
  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  const { errors } = form.formState;
  const { isPending, feedback, submit } = useActionSubmit(form.setError);

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => submit(() => requestPasswordReset(values)))}
      className="flex flex-col gap-5"
    >
      <FormFeedback feedback={feedback} />
      <FieldGroup className="gap-4">
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          error={errors.email?.message}
          {...form.register("email")}
        />
      </FieldGroup>
      <SubmitButton pending={isPending} pendingLabel="Sending link…">
        Send reset link
      </SubmitButton>
    </form>
  );
}
