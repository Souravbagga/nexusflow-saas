"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { FormFeedback } from "@/components/forms/form-feedback";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { errorOnly, FooterStatus } from "@/features/settings/components/footer-status";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { useActionSubmit } from "@/hooks/use-action-submit";
import { initials } from "@/lib/format/initials";
import { updateProfile } from "../actions";
import { profileFormSchema, type ProfileFormInput } from "../schemas";

export function DisplayNameForm({ fullName, email }: { fullName: string; email: string }) {
  const form = useForm<ProfileFormInput>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { fullName },
  });
  const { errors, isDirty } = form.formState;
  const { isPending, feedback, submit } = useActionSubmit(form.setError);
  // Live preview of the avatar initials while typing.
  const liveName = useWatch({ control: form.control, name: "fullName" });

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) =>
        submit(async () => {
          const result = await updateProfile(values);
          if (result.ok) form.reset(values);
          return result;
        }),
      )}
    >
      <SettingsCard
        title="Display name"
        description="How you appear to teammates on tasks, comments and the team page."
        footerNote={<FooterStatus feedback={feedback} note="Use 2 to 80 characters." />}
        footerAction={
          <SubmitButton layout="inline" pending={isPending} pendingLabel="Saving…" disabled={!isDirty}>
            Save
          </SubmitButton>
        }
      >
        <FormFeedback feedback={errorOnly(feedback)} />
        <div className="flex items-start gap-3">
          <Avatar className="size-9 shrink-0">
            <AvatarFallback className="bg-primary/15 text-[13px] font-medium text-primary">
              {initials(liveName?.trim() || email)}
            </AvatarFallback>
          </Avatar>
          <div className="w-full max-w-sm">
            <TextField
              label="Full name"
              hideLabel
              autoComplete="name"
              error={errors.fullName?.message}
              {...form.register("fullName")}
            />
          </div>
        </div>
      </SettingsCard>
    </form>
  );
}
