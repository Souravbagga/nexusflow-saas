"use server";

import { revalidatePath } from "next/cache";
import { GENERIC_ERROR, invalidInput, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { profileFormSchema } from "./schemas";

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = profileFormSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const supabase = await createClient();
  // RLS + column grants limit this to the caller's own name and avatar.
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName })
    .eq("id", user.id);

  if (error) {
    console.error("[profile] update:", error.code, error.message);
    return { ok: false, error: GENERIC_ERROR };
  }

  // The name appears in the header and greeting on every workspace page.
  revalidatePath("/w/[workspace]", "layout");
  return { ok: true, message: "Saved." };
}
