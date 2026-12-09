import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

/*
 * Minimal public landing page. A fuller marketing page (features, screenshots)
 * is written in Phase 10 once there is a real product to show.
 * Until auth exists (Phase 2), "Open the app" goes to a preview workspace URL.
 */
export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
        <Logo />
        <Button asChild variant="ghost" size="sm">
          <Link href="/w/acme">Open the app</Link>
        </Button>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 pb-24">
        <p className="mb-5 text-[13px] font-medium text-primary">Project management, in flow</p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Plan the work, move it forward, see where it stands.
        </h1>
        <p className="mt-5 max-w-xl text-base text-pretty text-muted-foreground">
          NexusFlow brings projects, tasks, boards and team workload into one fast,
          focused workspace, so your team spends less time updating tools and more
          time shipping.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button asChild size="lg">
            <Link href="/w/acme">
              Open the app
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
          <span className="text-xs text-subtle">Accounts and sign-up arrive in Phase 2.</span>
        </div>
      </main>
    </div>
  );
}
