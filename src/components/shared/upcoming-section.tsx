import { Check, type LucideIcon } from "lucide-react";
import { PageHeader } from "./page-header";

type UpcomingSectionProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  /** One sentence on what the section is for. */
  summary: string;
  /** What it will let people do, shown as a short checklist. */
  features: string[];
};

/**
 * Honest placeholder for a section that is still being built: says what is
 * coming instead of showing fake data or controls that do nothing.
 */
export function UpcomingSection({ title, description, icon: Icon, summary, features }: UpcomingSectionProps) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <PageHeader title={title} description={description} />
      <section className="rounded-lg border bg-surface">
        <div className="mx-auto flex max-w-lg flex-col items-center gap-5 px-6 py-14 text-center">
          <span className="grid size-11 place-items-center rounded-xl border bg-surface-raised text-primary">
            <Icon className="size-5" strokeWidth={1.75} />
          </span>
          <div className="space-y-2">
            <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              In development
            </span>
            <h2 className="text-base font-semibold tracking-tight">{title} is coming soon</h2>
            <p className="text-[13px] text-pretty text-muted-foreground">{summary}</p>
          </div>
          <ul className="grid w-full gap-2 rounded-lg border bg-background/40 p-4 text-left sm:grid-cols-2">
            {features.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-[13px]">
                <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span className="text-muted-foreground">{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
