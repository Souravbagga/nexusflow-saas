import { TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { AuthHeading } from "@/features/auth/components/auth-page";
import { authRoutes } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Link problem" };

const REASONS: Record<string, { title: string; description: string }> = {
  expired: {
    title: "This link has expired",
    description: "Email links work once and expire after a while. Request a new one to continue.",
  },
  invalid: {
    title: "This link isn't valid",
    description:
      "It may have been used already, copied incompletely, or opened in a different browser. Request a new one to continue.",
  },
  not_configured: {
    title: "Authentication isn't set up",
    description: "This environment has no Supabase keys. Add them to .env.local and restart.",
  },
};

export default function AuthErrorPage({ searchParams }: PageProps<"/auth/error">) {
  return (
    <>
      <span className="mb-5 grid size-10 place-items-center rounded-lg border bg-surface-raised text-warning">
        <TriangleAlert className="size-5" strokeWidth={1.5} />
      </span>
      <Suspense fallback={<AuthHeading title="Checking your link…" description="One moment." />}>
        <ErrorMessage searchParams={searchParams} />
      </Suspense>
      <div className="flex flex-col gap-2">
        <Button asChild size="lg" className="w-full">
          <Link href={authRoutes.login}>Back to sign in</Link>
        </Button>
        <Button asChild size="lg" variant="ghost" className="w-full">
          <Link href={authRoutes.forgotPassword}>Reset password</Link>
        </Button>
      </div>
    </>
  );
}

async function ErrorMessage({
  searchParams,
}: {
  searchParams: PageProps<"/auth/error">["searchParams"];
}) {
  const { reason } = await searchParams;
  const content = REASONS[typeof reason === "string" ? reason : ""] ?? REASONS.invalid;
  return <AuthHeading title={content.title} description={content.description} />;
}
