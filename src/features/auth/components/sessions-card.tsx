"use client";

import { LoaderCircle } from "lucide-react";
import { FormFeedback } from "@/components/forms/form-feedback";
import { Button } from "@/components/ui/button";
import { errorOnly, FooterStatus } from "@/features/settings/components/footer-status";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { useActionSubmit } from "@/hooks/use-action-submit";
import { signOutOtherSessions } from "../actions";

/** No form fields, so the hook's field-error mapping has nothing to target. */
const noFieldErrors = () => {};

export function SessionsCard() {
  const { isPending, feedback, submit } = useActionSubmit(noFieldErrors);

  return (
    <SettingsCard
      title="Sessions"
      description="Signed in on a shared or lost device? End every other session. You stay signed in here."
      footerNote={<FooterStatus feedback={feedback} note="Other devices will need to sign in again." />}
      footerAction={
        <Button
          variant="outline"
          disabled={isPending}
          onClick={() => submit(() => signOutOtherSessions())}
        >
          {isPending ? <LoaderCircle className="animate-spin" /> : null}
          Sign out other sessions
        </Button>
      }
    >
      <FormFeedback feedback={errorOnly(feedback)} />
    </SettingsCard>
  );
}
