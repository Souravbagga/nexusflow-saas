import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { UpcomingSection } from "@/components/shared/upcoming-section";

export const metadata: Metadata = { title: "Calendar" };

export default function Page() {
  return (
    <UpcomingSection
      title="Calendar"
      description="Deadlines and scheduled work."
      icon={CalendarDays}
      summary="Monthly and weekly views of task due dates, with scheduling by drag and drop."
      features={[
        "Month and week views",
        "Every task deadline",
        "Drag to reschedule",
        "Jump to any date",
      ]}
    />
  );
}
