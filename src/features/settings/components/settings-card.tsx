import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SettingsCardProps = {
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  /** Left side of the footer: a constraint, a hint, or why something is locked. */
  footerNote?: ReactNode;
  /** Right side of the footer: usually the Save button. */
  footerAction?: ReactNode;
  tone?: "default" | "danger";
  className?: string;
};

/**
 * One setting = one card: what it is, the control, and a footer with the rule
 * on the left and the action on the right. Each card saves on its own, so a
 * change never depends on another field being valid.
 */
export function SettingsCard({
  title,
  description,
  children,
  footerNote,
  footerAction,
  tone = "default",
  className,
}: SettingsCardProps) {
  const isDanger = tone === "danger";
  const hasFooter = footerNote !== undefined || footerAction !== undefined;

  return (
    <section
      className={cn(
        "overflow-hidden rounded-lg border bg-surface",
        isDanger && "border-danger/35",
        className,
      )}
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="space-y-1">
          <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
          {description ? (
            <div className="text-[13px] text-pretty text-muted-foreground">{description}</div>
          ) : null}
        </div>
        {children}
      </div>
      {hasFooter ? (
        <div
          className={cn(
            "flex min-h-13 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-5 py-2.5",
            isDanger ? "border-danger/25 bg-danger/5" : "bg-muted/40",
          )}
        >
          <div className="text-xs text-muted-foreground">{footerNote}</div>
          {footerAction ? <div className="ml-auto flex items-center gap-2">{footerAction}</div> : null}
        </div>
      ) : null}
    </section>
  );
}

/** Heading at the top of a settings page's content column. */
export function SettingsPageHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="space-y-1">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      <p className="text-[13px] text-muted-foreground">{description}</p>
    </div>
  );
}
