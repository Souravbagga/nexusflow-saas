import {
  CalendarDays,
  ChartNoAxesColumn,
  CircleCheck,
  FolderKanban,
  House,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  /** Path relative to /w/[workspace]. Empty string is the workspace home. */
  segment: string;
  icon: LucideIcon;
  /** Shortcut hint shown in tooltips: "G then <key>". Wired up in Phase 9b. */
  shortcut?: string;
};

export const primaryNav: NavItem[] = [
  { title: "Dashboard", segment: "", icon: House, shortcut: "D" },
  { title: "My tasks", segment: "my-tasks", icon: CircleCheck, shortcut: "M" },
  { title: "Projects", segment: "projects", icon: FolderKanban, shortcut: "P" },
  { title: "Calendar", segment: "calendar", icon: CalendarDays, shortcut: "C" },
];

export const workspaceNav: NavItem[] = [
  { title: "Team", segment: "team", icon: Users, shortcut: "T" },
  { title: "Reports", segment: "reports", icon: ChartNoAxesColumn, shortcut: "R" },
  { title: "Settings", segment: "settings", icon: Settings, shortcut: "S" },
];

export function workspaceHref(workspace: string, segment = "") {
  return segment ? `/w/${workspace}/${segment}` : `/w/${workspace}`;
}
