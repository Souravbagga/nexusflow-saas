"use client";

import { useState, useTransition } from "react";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { GENERIC_ERROR, type ActionResult } from "@/lib/action-result";

export type FormFeedbackState = { type: "error" | "success"; message: string };

/**
 * Runs a server action from a React Hook Form submit handler and maps
 * its result back onto the form: a banner for the overall result, and
 * per-field errors from server-side validation.
 *
 * `isPending` stays true while a successful action redirects, so the submit
 * button can't be pressed twice.
 */
export function useActionSubmit<TFieldValues extends FieldValues>(
  setError: UseFormSetError<TFieldValues>,
) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<FormFeedbackState | null>(null);

  function submit(
    run: () => Promise<ActionResult | undefined>,
    options?: { onSuccess?: (message: string) => void },
  ) {
    setFeedback(null);
    startTransition(async () => {
      let result: ActionResult | undefined;
      try {
        result = await run();
      } catch {
        setFeedback({ type: "error", message: GENERIC_ERROR });
        return;
      }

      // An action that redirects resolves without a value.
      if (!result) return;

      if (result.ok) {
        setFeedback({ type: "success", message: result.message });
        options?.onSuccess?.(result.message);
        return;
      }

      setFeedback({ type: "error", message: result.error });
      for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
        const message = messages?.[0];
        if (message) {
          setError(field as Path<TFieldValues>, { type: "server", message });
        }
      }
    });
  }

  return { isPending, feedback, submit };
}
