import type { Metadata } from "next";
import { Bell } from "lucide-react";
import { UpcomingSection } from "@/components/shared/upcoming-section";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return (
    <UpcomingSection
      title="Notifications"
      description="Assignments, comments, status changes and reminders."
      icon={Bell}
      summary="A real-time inbox of everything that needs your attention."
      features={[
        "Task assignments",
        "Comments and mentions",
        "Status changes",
        "Deadline reminders",
      ]}
    />
  );
}
