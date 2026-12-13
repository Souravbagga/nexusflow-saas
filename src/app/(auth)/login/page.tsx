import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthFooter, AuthFormSkeleton, AuthHeading } from "@/features/auth/components/auth-page";
import { LoginForm } from "@/features/auth/components/login-form";
import { authRoutes } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <AuthHeading title="Sign in to NexusFlow" description="Welcome back. Enter your details to continue." />
      {/* `?next=` is request data, so only the form waits for it. */}
      <Suspense fallback={<AuthFormSkeleton />}>
        <LoginFormWithRedirect searchParams={searchParams} />
      </Suspense>
      <AuthFooter>
        New to NexusFlow? <Link href={authRoutes.signup}>Create an account</Link>
      </AuthFooter>
    </>
  );
}

async function LoginFormWithRedirect({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const { next } = await searchParams;
  // Passed through as-is; the server action validates it before redirecting.
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}
