export type NavIconKey =
  | "dashboard"
  | "explore"
  | "pathways"
  | "journey"
  | "opportunities"
  | "mentors"
  | "saved"
  | "assistant"
  | "notifications"
  | "profile";

export type NavItem = {
  label: string;
  href: string;
  enabled: boolean;
  icon?: NavIconKey;
  phaseNote?: string;
};

export const publicNavigation: NavItem[] = [
  { label: "Home", href: "/", enabled: true },
  { label: "Explore", href: "/explore", enabled: true },
  { label: "Opportunities", href: "/opportunities", enabled: true },
  { label: "Mentors", href: "/mentors", enabled: true },
  { label: "Safety & Parents", href: "/safety", enabled: true },
];

export const studentNavigation: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", enabled: true, icon: "dashboard" },
  { label: "Explore", href: "/explore", enabled: true, icon: "explore" },
  { label: "Pathways", href: "/pathways", enabled: true, icon: "pathways" },
  { label: "My Journey", href: "/journey", enabled: true, icon: "journey" },
  {
    label: "Opportunities",
    href: "/opportunities",
    enabled: true,
    icon: "opportunities",
  },
  { label: "Mentors", href: "/mentors", enabled: true, icon: "mentors" },
  { label: "Saved", href: "/saved-opportunities", enabled: true, icon: "saved" },
  { label: "Assistant", href: "/assistant", enabled: true, icon: "assistant" },
  { label: "Notifications", href: "/notifications", enabled: true, icon: "notifications" },
  { label: "Profile", href: "/profile", enabled: true, icon: "profile" },
];
