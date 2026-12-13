import type { Metadata } from "next";
import { SettingsCard, SettingsPageHeading } from "@/features/settings/components/settings-card";
import { ThemePicker } from "@/features/settings/components/theme-picker";

export const metadata: Metadata = { title: "Appearance" };

export default function AppearanceSettingsPage() {
  return (
    <>
      <SettingsPageHeading title="Appearance" description="How NexusFlow looks on this device." />
      <SettingsCard
        title="Theme"
        description="System follows your operating system's light or dark setting."
        footerNote="Applies instantly and is remembered on this device."
      >
        <ThemePicker />
      </SettingsCard>
    </>
  );
}
