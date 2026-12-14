"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { GENERIC_ERROR, type ActionResult } from "@/lib/action-result";

/**
 * Runs a server action that isn't tied to a form (archive, remove, change
 * role…) and reports the outcome as a toast.
 */
export function useActionToast() {
  const [isPending, startTransition] = useTransition();

  function run(
    action: () => Promise<ActionResult | undefined>,
    options?: { onSuccess?: () => void },
  ) {
    startTransition(async () => {
      let result: ActionResult | undefined;
      try {
        result = await action();
      } catch {
        toast.error(GENERIC_ERROR);
        return;
      }
      // An action that redirects resolves without a value.
      if (!result) return;
      if (result.ok) {
        toast.success(result.message);
        options?.onSuccess?.();
      } else {
        toast.error(result.error);
      }
    });
  }

  return { isPending, run };
}
