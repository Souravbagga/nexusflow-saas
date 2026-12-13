"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormFeedback } from "@/components/forms/form-feedback";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { errorOnly, FooterStatus } from "@/features/settings/components/footer-status";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { useActionSubmit } from "@/hooks/use-action-submit";
import { changePassword } from "../actions";
import { resetPasswordSchema, type ResetPasswordInput } from "../schemas";

const EMPTY: ResetPasswordInput = { password: "", confirmPassword: "" };

export function ChangePasswordForm() {
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: EMPTY,
  });
  const { errors, isDirty } = form.formState;
  const { isPending, feedback, submit } = useActionSubmit(form.setError);

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) =>
        submit(async () => {
          const result = await changePassword(values);
          // Never leave a password sitting in the form after success.
          if (result.ok) form.reset(EMPTY);
          return result;
        }),
      )}
    >
      <SettingsCard
        title="Password"
        description="Choose a strong password you don't use anywhere else."
        footerNote={
          <FooterStatus
            feedback={feedback}
            note="At least 8 characters, with a letter and a number."
          />
        }
        footerAction={
          <SubmitButton layout="inline" pending={isPending} pendingLabel="Updating…" disabled={!isDirty}>
            Update password
          </SubmitButton>
        }
      >
        <FormFeedback feedback={errorOnly(feedback)} />
        <div className="grid max-w-sm gap-4">
          <TextField
            label="New password"
            type="password"
            autoComplete="new-password"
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
        </div>
      </SettingsCard>
    </form>
  );
}
