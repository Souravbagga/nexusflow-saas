import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { authRoutes } from "@/lib/auth/routes";

/*
 * Minimal public landing page. A fuller marketing page (features, screenshots)
 * is written in Phase 10 once there is a real product to show.
 * Kept static (no session read), so it prerenders fully. Signed-in visitors
 * who click "Sign in" are sent straight to the app by the proxy.
 */
export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
        <Logo />
        <nav className="flex items-center gap-1">
          <Button asChild variant="ghost" size="sm">
            <Link href={authRoutes.login}>Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href={authRoutes.signup}>Get started</Link>
          </Button>
        </nav>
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
            <Link href={authRoutes.signup}>
              Create your workspace
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link href={authRoutes.login}>Sign in</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
