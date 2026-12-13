import type { Metadata } from "next";
import Link from "next/link";
import { AuthFooter, AuthHeading } from "@/features/auth/components/auth-page";
import { SignupForm } from "@/features/auth/components/signup-form";
import { authRoutes } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <>
      <AuthHeading
        title="Create your account"
        description="Set up NexusFlow for your team. It takes less than a minute."
      />
      <SignupForm />
      <AuthFooter>
        Already have an account? <Link href={authRoutes.login}>Sign in</Link>
      </AuthFooter>
    </>
  );
}
