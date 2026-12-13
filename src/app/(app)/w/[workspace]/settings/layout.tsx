import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsNav } from "@/features/settings/components/settings-nav";

/*
 * Settings frame: page title, sub-navigation and a readable content column.
 * The nav reads the URL, so it streams in behind a same-size skeleton.
 */
export default function SettingsLayout({ children }: LayoutProps<"/w/[workspace]/settings">) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <PageHeader title="Settings" description="Manage your account and this workspace." />
      <div className="flex flex-col gap-6 md:flex-row md:gap-10">
        <Suspense fallback={<SettingsNavSkeleton />}>
          <SettingsNav />
        </Suspense>
        <div className="flex min-w-0 flex-1 flex-col gap-5 md:max-w-2xl">{children}</div>
      </div>
    </div>
  );
}

function SettingsNavSkeleton() {
  return (
    <div className="flex gap-4 border-b pb-2 md:w-52 md:shrink-0 md:flex-col md:gap-2 md:border-0" aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-5 w-20 md:h-7 md:w-full" />
      ))}
    </div>
  );
}
