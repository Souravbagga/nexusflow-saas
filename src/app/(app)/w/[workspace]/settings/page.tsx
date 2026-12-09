import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { UpcomingSection } from "@/components/shared/upcoming-section";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <UpcomingSection
      title="Settings"
      description="Manage your profile, workspace and preferences."
      icon={Settings}
      phase="Phases 2–7"
      summary="Profile, account, appearance, notification preferences and workspace administration."
    />
  );
}
