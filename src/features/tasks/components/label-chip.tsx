import { colorClasses } from "@/features/projects/constants";
import { cn } from "@/lib/utils";
import type { Label } from "../types";

export function LabelChip({ label, className }: { label: Label; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 max-w-40 items-center gap-1.5 rounded-full border px-2 text-[11px] font-medium text-muted-foreground",
        className,
      )}
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", colorClasses[label.color].swatch)} />
      <span className="truncate">{label.name}</span>
    </span>
  );
}
