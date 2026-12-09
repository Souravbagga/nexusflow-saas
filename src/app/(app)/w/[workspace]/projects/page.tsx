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
      phase="Phase 4"
      summary="Create, organise and archive projects, then track their progress in grid or list view."
    />
  );
}
