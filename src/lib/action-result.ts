import { z } from "zod";

/**
 * What a server action returns when it does not redirect. Shared by every
 * feature so forms handle results the same way.
 * `fieldErrors` mirrors the Zod schema so forms can show errors per field.
 */
export type ActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };

export const GENERIC_ERROR = "Something went wrong. Please try again.";

/** Result for input that failed Zod validation on the server. */
export function invalidInput(error: z.ZodError): ActionResult {
  return {
    ok: false,
    error: "Check the highlighted fields.",
    fieldErrors: z.flattenError(error).fieldErrors,
  };
}

export function fieldError(field: string, message: string): ActionResult {
  return { ok: false, error: message, fieldErrors: { [field]: [message] } };
}
