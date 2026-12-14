import { cn } from "@/lib/utils";

/** "3 of 8 tasks done" as a slim bar with a percentage. */
export function ProgressBar({ done, total, className }: { done: number; total: number; className?: string }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={`${done} of ${total} tasks done`}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-accent"
      >
        <div
          className={cn("h-full rounded-full transition-[width]", percent === 100 ? "bg-success" : "bg-primary")}
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="w-9 text-right text-xs text-muted-foreground tabular-nums">{percent}%</span>
    </div>
  );
}
