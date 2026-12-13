import { z } from "zod";

/*
 * Mirrors the CHECK constraints in the migration, so most mistakes are caught
 * in the browser. The database constraints remain the final word.
 */

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const workspaceNameSchema = z
  .string()
  .trim()
  .min(2, "Use at least 2 characters")
  .max(60, "Use 60 characters or fewer");

export const workspaceSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Use at least 3 characters")
  .max(40, "Use 40 characters or fewer")
  .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens");

export const workspaceFormSchema = z.object({
  name: workspaceNameSchema,
  slug: workspaceSlugSchema,
});

export type WorkspaceFormInput = z.infer<typeof workspaceFormSchema>;

/**
 * Suggests a URL slug from a workspace name: "Acme Design Co." → "acme-design-co".
 * Accents are folded ("Café" → "cafe"); anything else non-alphanumeric
 * becomes a single hyphen.
 */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

export const renameWorkspaceSchema = z.object({ name: workspaceNameSchema });
export const workspaceUrlSchema = z.object({ slug: workspaceSlugSchema });

export type RenameWorkspaceInput = z.infer<typeof renameWorkspaceSchema>;
export type WorkspaceUrlInput = z.infer<typeof workspaceUrlSchema>;
