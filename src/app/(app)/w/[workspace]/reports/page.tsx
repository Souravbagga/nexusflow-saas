import type { Metadata } from "next";
import { ChartNoAxesColumn } from "lucide-react";
import { UpcomingSection } from "@/components/shared/upcoming-section";

export const metadata: Metadata = { title: "Reports" };

export default function Page() {
  return (
    <UpcomingSection
      title="Reports"
      description="Completion, productivity and trends."
      icon={ChartNoAxesColumn}
      summary="Project completion, overdue work, team productivity and CSV export."
      features={[
        "Project and task completion",
        "Overdue work",
        "Team productivity",
        "CSV export",
      ]}
    />
  );
}
