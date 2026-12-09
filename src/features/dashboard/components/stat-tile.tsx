import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type StatTileProps = {
  label: string;
  /** `null` renders an em dash: "no data yet", never a fake number. */
  value: number | null;
  icon: LucideIcon;
  hint?: string;
  tone?: "default" | "danger";
};

export function StatTile({ label, value, icon: Icon, hint, tone = "default" }: StatTileProps) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-surface p-4">
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-[13px]">{label}</span>
        <Icon
          className={cn("size-4", tone === "danger" ? "text-danger" : "text-subtle")}
          strokeWidth={1.75}
        />
      </div>
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-2xl font-semibold tracking-tight tabular">
          {value ?? "—"}
        </span>
        {hint ? <span className="text-xs text-subtle">{hint}</span> : null}
      </div>
    </div>
  );
}
