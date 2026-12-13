import type { Metadata } from "next";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { SessionsCard } from "@/features/auth/components/sessions-card";
import { SettingsPageHeading } from "@/features/settings/components/settings-card";

export const metadata: Metadata = { title: "Security" };

export default function SecuritySettingsPage() {
  return (
    <>
      <SettingsPageHeading title="Security" description="Your password and where you're signed in." />
      <ChangePasswordForm />
      <SessionsCard />
    </>
  );
}
