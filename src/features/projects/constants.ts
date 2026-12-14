import type { Enums } from "@/lib/supabase/database.types";

export type ProjectStatus = Enums<"project_status">;
export type ProjectRole = Enums<"project_role">;

export const projectStatuses = ["planned", "active", "on_hold", "completed"] as const satisfies readonly ProjectStatus[];

export const statusMeta: Record<ProjectStatus, { label: string; dot: string }> = {
  planned: { label: "Planned", dot: "bg-status-todo" },
  active: { label: "Active", dot: "bg-info" },
  on_hold: { label: "On hold", dot: "bg-warning" },
  completed: { label: "Completed", dot: "bg-status-done" },
};

/*
 * The database stores a palette key, never a CSS value. Tailwind needs the
 * full class names written out to generate them.
 */
export const projectColors = [
  "violet",
  "blue",
  "cyan",
  "green",
  "amber",
  "orange",
  "red",
  "pink",
  "slate",
] as const;

export type ProjectColor = (typeof projectColors)[number];

export const colorClasses: Record<ProjectColor, { swatch: string; soft: string; label: string }> = {
  violet: { swatch: "bg-violet-500", soft: "bg-violet-500/15 text-violet-600 dark:text-violet-400", label: "Violet" },
  blue: { swatch: "bg-blue-500", soft: "bg-blue-500/15 text-blue-600 dark:text-blue-400", label: "Blue" },
  cyan: { swatch: "bg-cyan-500", soft: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400", label: "Cyan" },
  green: { swatch: "bg-emerald-500", soft: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400", label: "Green" },
  amber: { swatch: "bg-amber-500", soft: "bg-amber-500/15 text-amber-600 dark:text-amber-400", label: "Amber" },
  orange: { swatch: "bg-orange-500", soft: "bg-orange-500/15 text-orange-600 dark:text-orange-400", label: "Orange" },
  red: { swatch: "bg-rose-500", soft: "bg-rose-500/15 text-rose-600 dark:text-rose-400", label: "Red" },
  pink: { swatch: "bg-pink-500", soft: "bg-pink-500/15 text-pink-600 dark:text-pink-400", label: "Pink" },
  slate: { swatch: "bg-slate-500", soft: "bg-slate-500/15 text-slate-600 dark:text-slate-400", label: "Slate" },
};

export function asProjectColor(value: string): ProjectColor {
  return (projectColors as readonly string[]).includes(value) ? (value as ProjectColor) : "violet";
}

export const projectRoleLabels: Record<ProjectRole, string> = {
  lead: "Lead",
  member: "Member",
};
