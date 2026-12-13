import {
  Bell,
  Building2,
  Palette,
  ShieldCheck,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

export type SettingsNavItem = {
  title: string;
  /** Path under /w/[workspace]/settings/. */
  segment: string;
  icon: LucideIcon;
  /** Listed so people know it is planned, but not clickable yet. */
  comingSoon?: boolean;
};

export const settingsNav: { label: string; items: SettingsNavItem[] }[] = [
  {
    label: "Account",
    items: [
      { title: "Profile", segment: "profile", icon: UserRound },
      { title: "Security", segment: "security", icon: ShieldCheck },
      { title: "Appearance", segment: "appearance", icon: Palette },
      { title: "Notifications", segment: "notifications", icon: Bell, comingSoon: true },
    ],
  },
  {
    label: "Workspace",
    items: [
      { title: "General", segment: "workspace", icon: Building2 },
      { title: "Members", segment: "members", icon: Users, comingSoon: true },
    ],
  },
];
