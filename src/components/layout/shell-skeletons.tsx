import { Skeleton } from "@/components/ui/skeleton";

/** Same footprint as AppSidebar so the layout never shifts while it streams in. */
export function SidebarSkeleton() {
  return (
    <aside
      aria-hidden="true"
      className="fixed inset-y-0 left-0 z-30 hidden w-sidebar flex-col border-r border-sidebar-border bg-sidebar md:flex sidebar-collapsed:w-sidebar-collapsed"
    >
      <div className="flex h-header items-center gap-2 px-4">
        <Skeleton className="size-6 rounded-md" />
        <Skeleton className="h-3.5 w-24 sidebar-collapsed:hidden" />
      </div>
      <div className="flex flex-col gap-2 px-4 py-4">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-4 w-full sidebar-collapsed:w-4" />
        ))}
      </div>
    </aside>
  );
}

export function HeaderSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="sticky top-0 z-20 flex h-header items-center gap-2 border-b px-3 md:px-5"
    >
      <Skeleton className="h-8 w-full max-w-sm" />
      <div className="ml-auto flex items-center gap-2">
        <Skeleton className="size-7 rounded-md" />
        <Skeleton className="size-7 rounded-md" />
        <Skeleton className="size-7 rounded-full" />
      </div>
    </div>
  );
}
