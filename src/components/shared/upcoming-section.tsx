import type { LucideIcon } from "lucide-react";
import { EmptyState } from "./empty-state";
import { PageHeader } from "./page-header";
import { Panel } from "./panel";

type UpcomingSectionProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  phase: string;
  summary: string;
};

/**
 * Honest placeholder for sections whose functionality lands in a later
 * development phase. Keeps navigation working without pretending.
 */
export function UpcomingSection({ title, description, icon, phase, summary }: UpcomingSectionProps) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <PageHeader title={title} description={description} />
      <Panel>
        <EmptyState icon={icon} title={`Available in ${phase}`} description={summary} />
      </Panel>
    </div>
  );
}
