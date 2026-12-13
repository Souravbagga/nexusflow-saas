"use client";

import { useState, useTransition } from "react";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { GENERIC_AUTH_ERROR } from "../errors";
import type { AuthActionResult } from "../types";

export type AuthFeedback = { type: "error" | "success"; message: string };

/**
 * Runs an auth server action from a React Hook Form submit handler and maps
 * its result back onto the form: a banner for the overall result, and
 * per-field errors from server-side validation.
 *
 * `isPending` stays true while a successful action redirects, so the submit
 * button can't be pressed twice.
 */
export function useAuthSubmit<TFieldValues extends FieldValues>(
  setError: UseFormSetError<TFieldValues>,
) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<AuthFeedback | null>(null);

  function submit(run: () => Promise<AuthActionResult | undefined>) {
    setFeedback(null);
    startTransition(async () => {
      let result: AuthActionResult | undefined;
      try {
        result = await run();
      } catch {
        setFeedback({ type: "error", message: GENERIC_AUTH_ERROR });
        return;
      }

      // An action that redirects resolves without a value.
      if (!result) return;

      if (result.ok) {
        setFeedback({ type: "success", message: result.message });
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
