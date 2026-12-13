import type { Metadata } from "next";
import { CircleCheck } from "lucide-react";
import { UpcomingSection } from "@/components/shared/upcoming-section";

export const metadata: Metadata = { title: "My tasks" };

export default function Page() {
  return (
    <UpcomingSection
      title="My tasks"
      description="Everything assigned to you, grouped by due date."
      icon={CircleCheck}
      summary="Tasks assigned to you across every project, with priorities and deadlines."
      features={[
        "Everything assigned to you",
        "Grouped by due date",
        "Priorities and labels",
        "Quick status updates",
      ]}
    />
  );
}
