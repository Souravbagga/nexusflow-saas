"use client";

import { useTransition } from "react";
import { signOut } from "../actions";

/** Text-style "Log out" for footers. The account menu has its own item. */
export function SignOutButton() {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => startTransition(() => signOut())}
      className="font-medium text-foreground underline-offset-4 hover:underline disabled:opacity-60"
    >
      {isPending ? "Logging out…" : "Log out"}
    </button>
  );
}
