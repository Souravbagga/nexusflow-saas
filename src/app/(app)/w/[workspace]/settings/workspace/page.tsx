import type { Metadata } from "next";
import { Building2 } from "lucide-react";
import { UpcomingSection } from "@/components/shared/upcoming-section";

export const metadata: Metadata = { title: "Workspace settings" };

export default function Page() {
  return (
    <UpcomingSection
      title="Workspace settings"
      description="Name, URL and workspace-level options."
      icon={Building2}
      phase="Phase 3"
      summary="Rename the workspace, change its URL and manage destructive actions."
    />
  );
}
