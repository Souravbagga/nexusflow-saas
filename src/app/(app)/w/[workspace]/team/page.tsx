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
      summary="Invite teammates, assign roles and see what each member is working on."
      features={[
        "Invite teammates by email",
        "Owner, admin, manager and member roles",
        "Remove or change access",
        "Each member's workload",
      ]}
    />
  );
}
