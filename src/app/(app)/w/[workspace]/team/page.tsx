import type { Metadata } from "next";
import { Users } from "lucide-react";
import { UpcomingSection } from "@/components/shared/upcoming-section";

export const metadata: Metadata = { title: "Team" };

export default function Page() {
  return (
    <UpcomingSection
      title="Team"
      description="Members, roles and invitations."
      icon={Users}
      phase="Phase 7"
      summary="Invite teammates, assign roles and see what each member is working on."
    />
  );
}
