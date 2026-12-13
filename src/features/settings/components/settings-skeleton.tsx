import { Skeleton } from "@/components/ui/skeleton";

/** Same footprint as a SettingsCard with one field, so nothing jumps on load. */
export function SettingsCardSkeleton({ count = 1 }: { count?: number }) {
  return Array.from({ length: count }, (_, index) => (
    <div key={index} className="overflow-hidden rounded-lg border bg-surface" aria-hidden="true">
      <div className="flex flex-col gap-4 p-5">
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3.5 w-72 max-w-full" />
        </div>
        <Skeleton className="h-9 w-full max-w-sm" />
      </div>
      <div className="flex h-13 items-center justify-between border-t bg-muted/40 px-5">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-8 w-16" />
      </div>
    </div>
  ));
}
