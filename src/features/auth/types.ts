/**
 * What an auth server action returns when it does not redirect.
 * `fieldErrors` mirrors the Zod schema so forms can show errors per field.
 */
export type AuthActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };
