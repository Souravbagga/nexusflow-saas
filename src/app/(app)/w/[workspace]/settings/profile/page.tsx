import type { Metadata } from "next";
import { Suspense } from "react";
import { DisplayNameForm } from "@/features/profile/components/display-name-form";
import { getMyProfile } from "@/features/profile/queries";
import { SettingsCard, SettingsPageHeading } from "@/features/settings/components/settings-card";
import { SettingsCardSkeleton } from "@/features/settings/components/settings-skeleton";

export const metadata: Metadata = { title: "Profile" };

export default function ProfileSettingsPage() {
  return (
    <>
      <SettingsPageHeading title="Profile" description="Your personal details, shared across every workspace." />
      <Suspense fallback={<SettingsCardSkeleton count={2} />}>
        <ProfileCards />
      </Suspense>
    </>
  );
}

async function ProfileCards() {
  const profile = await getMyProfile();
  return (
    <>
      <DisplayNameForm fullName={profile.fullName} email={profile.email} />
      <SettingsCard
        title="Email address"
        description="The address you sign in with and receive notifications at."
        footerNote="Changing your email address isn't available yet."
      >
        <p className="w-fit max-w-full truncate rounded-md border bg-muted/40 px-3 py-2 text-sm font-medium">
          {profile.email}
        </p>
      </SettingsCard>
    </>
  );
}
