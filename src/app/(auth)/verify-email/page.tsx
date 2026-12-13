import { MailCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthFooter, AuthHeading } from "@/features/auth/components/auth-page";
import { authRoutes } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Confirm your email" };

export default function VerifyEmailPage() {
  return (
    <>
      <span className="mb-5 grid size-10 place-items-center rounded-lg border bg-surface-raised text-primary">
        <MailCheck className="size-5" strokeWidth={1.5} />
      </span>
      <AuthHeading
        title="Check your inbox"
        description="We've sent a confirmation link to the address you signed up with. Open it on this device to activate your account."
      />
      <ul className="space-y-2 text-[13px] text-muted-foreground">
        <li>The link expires after 24 hours.</li>
        <li>Can&apos;t find it? Check your spam or promotions folder.</li>
      </ul>
      <AuthFooter>
        Already confirmed? <Link href={authRoutes.login}>Sign in</Link>
      </AuthFooter>
    </>
  );
}
