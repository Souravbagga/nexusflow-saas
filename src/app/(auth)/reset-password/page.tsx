import { KeyRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { AuthFormSkeleton, AuthHeading } from "@/features/auth/components/auth-page";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { authRoutes } from "@/lib/auth/routes";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Choose a new password" };

/*
 * Reached from the password-reset email: /auth/confirm has already exchanged
 * the token for a session. Without that session, the link was expired or
 * opened elsewhere, so we offer a fresh one instead of a form that would fail.
 */
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthFormSkeleton />}>
      <ResetPasswordContent />
    </Suspense>
  );
}

async function ResetPasswordContent() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex flex-col items-start gap-4">
        <span className="grid size-10 place-items-center rounded-lg border bg-surface-raised text-subtle">
          <KeyRound className="size-5" strokeWidth={1.5} />
        </span>
        <AuthHeading
          title="This reset link has expired"
          description="Reset links work once and expire after an hour. Request a new one to choose your password."
        />
        <Button asChild size="lg" className="-mt-3 w-full">
          <Link href={authRoutes.forgotPassword}>Request a new link</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <AuthHeading
        title="Choose a new password"
        description={
          <>
            For <span className="font-medium text-foreground">{user.email}</span>. You&apos;ll stay
            signed in on this device.
          </>
        }
      />
      <ResetPasswordForm />
    </>
  );
}
