import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";

/** Title + supporting line at the top of each auth page. */
export function AuthHeading({ title, description }: { title: string; description: ReactNode }) {
  return (
    <div className="mb-7 space-y-1.5">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <p className="text-[13px] text-pretty text-muted-foreground">{description}</p>
    </div>
  );
}

/** Secondary links under a form ("New here? Create an account"). */
export function AuthFooter({ children }: { children: ReactNode }) {
  return (
    <p className="mt-7 border-t pt-5 text-[13px] text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline-offset-4 [&_a:hover]:underline">
      {children}
    </p>
  );
}

/** Same-size placeholder for a form that waits on request data. */
export function AuthFormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="flex flex-col gap-5" aria-hidden="true">
      <div className="flex flex-col gap-4">
        {Array.from({ length: fields }, (_, index) => (
          <div key={index} className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
      <Skeleton className="h-9 w-full" />
    </div>
  );
}
