import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import { UpcomingSection } from "@/components/shared/upcoming-section";

export const metadata: Metadata = { title: "Profile" };

export default function Page() {
  return (
    <UpcomingSection
      title="Profile"
      description="Your name, avatar and personal details."
      icon={UserRound}
      phase="Phase 3"
      summary="Edit how you appear to your teammates."
    />
  );
}
