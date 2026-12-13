import type { Metadata } from "next";
import Link from "next/link";
import { AuthFooter, AuthHeading } from "@/features/auth/components/auth-page";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { authRoutes } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeading
        title="Reset your password"
        description="Enter the email you signed up with and we'll send you a link to choose a new password."
      />
      <ForgotPasswordForm />
      <AuthFooter>
        Remembered it? <Link href={authRoutes.login}>Back to sign in</Link>
      </AuthFooter>
    </>
  );
}
