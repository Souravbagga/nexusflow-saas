import { Skeleton } from "@/components/ui/skeleton";

export function BoardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading board">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-lg" />
        <div className="space-y-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-3.5 w-32" />
        </div>
      </div>
      <Skeleton className="h-8 w-full max-w-md" />
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 4 }, (_, column) => (
          <div key={column} className="flex w-[17.5rem] shrink-0 flex-col gap-2 rounded-xl border p-2 md:w-auto md:flex-1">
            <Skeleton className="h-6 w-24" />
            {Array.from({ length: 3 - (column % 2) }, (_, card) => (
              <Skeleton key={card} className="h-20 w-full rounded-lg" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
