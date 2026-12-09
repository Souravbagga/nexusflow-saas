import { cn } from "@/lib/utils";

/**
 * NexusFlow mark: three nodes joined into a flow — a small directed graph.
 * Single colour (currentColor) so it works on any surface.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("size-5", className)}
    >
      <path
        d="M6 7.5 12 16.5 18 7.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.55"
      />
      <circle cx="6" cy="7" r="2.75" fill="currentColor" />
      <circle cx="18" cy="7" r="2.75" fill="currentColor" />
      <circle cx="12" cy="17" r="2.75" fill="currentColor" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground">
        <LogoMark className="size-4" />
      </span>
      <span className="text-[15px] font-semibold tracking-tight">NexusFlow</span>
    </span>
  );
}
