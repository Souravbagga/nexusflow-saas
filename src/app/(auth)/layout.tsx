import Link from "next/link";
import { Logo } from "@/components/brand/logo";

/*
 * Shared frame for sign-in, sign-up and password pages: a single focused
 * column, no app chrome. Fully static, so it is part of the prerendered shell.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center px-6">
        <Link href="/" aria-label="NexusFlow home" className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Logo />
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-6 pt-[8vh] pb-16 sm:pt-[12vh]">
        <div className="w-full max-w-[360px]">{children}</div>
      </main>
    </div>
  );
}
