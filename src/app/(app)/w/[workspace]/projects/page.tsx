import type { Metadata } from "next";
import { FolderKanban } from "lucide-react";
import { UpcomingSection } from "@/components/shared/upcoming-section";

export const metadata: Metadata = { title: "Projects" };

export default function Page() {
  return (
    <UpcomingSection
      title="Projects"
      description="All projects in this workspace."
      icon={FolderKanban}
      summary="Create, organise and archive projects, then track their progress in grid or list view."
      features={[
        "Grid and list views",
        "Create, edit and archive projects",
        "Project members and roles",
        "Progress at a glance",
      ]}
    />
  );
}
