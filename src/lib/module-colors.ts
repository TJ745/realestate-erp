/**
 * Per-module accent color system. Every value below is a full literal
 * Tailwind class string — never construct these dynamically (e.g.
 * `text-${color}-400`), because Tailwind only generates utility classes it
 * can see written out in source; a template-interpolated class name is
 * invisible to it and silently produces no styles.
 */

export type ColorKey =
  | "blue"
  | "emerald"
  | "cyan"
  | "amber"
  | "violet"
  | "orange"
  | "purple"
  | "red"
  | "rose"
  | "green"
  | "teal"
  | "indigo"
  | "slate"
  | "pink";

export type Accent = {
  /** Icon foreground color. */
  icon: string;
  /** Tinted background for an icon tile. */
  iconBg: string;
  /** Border color, ~40% opacity — matches the existing status-badge convention. */
  border: string;
  /** Subtle ring, for left-indicator bars / focus-adjacent accents. */
  ring: string;
  /** Badge text color (same hue as icon, kept as a distinct key for call-site clarity). */
  badgeText: string;
  /** Badge border color. */
  badgeBorder: string;
  /** Solid fill, for small indicator bars/dots. */
  indicator: string;
};

export const ACCENT: Record<ColorKey, Accent> = {
  blue: {
    icon: "text-blue-400",
    iconBg: "bg-blue-500/10",
    border: "border-blue-400/40",
    ring: "ring-blue-400/20",
    badgeText: "text-blue-400",
    badgeBorder: "border-blue-400/40",
    indicator: "bg-blue-400",
  },
  emerald: {
    icon: "text-emerald-400",
    iconBg: "bg-emerald-500/10",
    border: "border-emerald-400/40",
    ring: "ring-emerald-400/20",
    badgeText: "text-emerald-400",
    badgeBorder: "border-emerald-400/40",
    indicator: "bg-emerald-400",
  },
  cyan: {
    icon: "text-cyan-400",
    iconBg: "bg-cyan-500/10",
    border: "border-cyan-400/40",
    ring: "ring-cyan-400/20",
    badgeText: "text-cyan-400",
    badgeBorder: "border-cyan-400/40",
    indicator: "bg-cyan-400",
  },
  amber: {
    icon: "text-amber-400",
    iconBg: "bg-amber-500/10",
    border: "border-amber-400/40",
    ring: "ring-amber-400/20",
    badgeText: "text-amber-400",
    badgeBorder: "border-amber-400/40",
    indicator: "bg-amber-400",
  },
  violet: {
    icon: "text-violet-400",
    iconBg: "bg-violet-500/10",
    border: "border-violet-400/40",
    ring: "ring-violet-400/20",
    badgeText: "text-violet-400",
    badgeBorder: "border-violet-400/40",
    indicator: "bg-violet-400",
  },
  orange: {
    icon: "text-orange-400",
    iconBg: "bg-orange-500/10",
    border: "border-orange-400/40",
    ring: "ring-orange-400/20",
    badgeText: "text-orange-400",
    badgeBorder: "border-orange-400/40",
    indicator: "bg-orange-400",
  },
  purple: {
    icon: "text-purple-400",
    iconBg: "bg-purple-500/10",
    border: "border-purple-400/40",
    ring: "ring-purple-400/20",
    badgeText: "text-purple-400",
    badgeBorder: "border-purple-400/40",
    indicator: "bg-purple-400",
  },
  red: {
    icon: "text-red-400",
    iconBg: "bg-red-500/10",
    border: "border-red-400/40",
    ring: "ring-red-400/20",
    badgeText: "text-red-400",
    badgeBorder: "border-red-400/40",
    indicator: "bg-red-400",
  },
  rose: {
    icon: "text-rose-400",
    iconBg: "bg-rose-500/10",
    border: "border-rose-400/40",
    ring: "ring-rose-400/20",
    badgeText: "text-rose-400",
    badgeBorder: "border-rose-400/40",
    indicator: "bg-rose-400",
  },
  green: {
    icon: "text-green-400",
    iconBg: "bg-green-500/10",
    border: "border-green-400/40",
    ring: "ring-green-400/20",
    badgeText: "text-green-400",
    badgeBorder: "border-green-400/40",
    indicator: "bg-green-400",
  },
  teal: {
    icon: "text-teal-400",
    iconBg: "bg-teal-500/10",
    border: "border-teal-400/40",
    ring: "ring-teal-400/20",
    badgeText: "text-teal-400",
    badgeBorder: "border-teal-400/40",
    indicator: "bg-teal-400",
  },
  indigo: {
    icon: "text-indigo-400",
    iconBg: "bg-indigo-500/10",
    border: "border-indigo-400/40",
    ring: "ring-indigo-400/20",
    badgeText: "text-indigo-400",
    badgeBorder: "border-indigo-400/40",
    indicator: "bg-indigo-400",
  },
  slate: {
    icon: "text-slate-400",
    iconBg: "bg-slate-500/10",
    border: "border-slate-400/40",
    ring: "ring-slate-400/20",
    badgeText: "text-slate-400",
    badgeBorder: "border-slate-400/40",
    indicator: "bg-slate-400",
  },
  pink: {
    icon: "text-pink-400",
    iconBg: "bg-pink-500/10",
    border: "border-pink-400/40",
    ring: "ring-pink-400/20",
    badgeText: "text-pink-400",
    badgeBorder: "border-pink-400/40",
    indicator: "bg-pink-400",
  },
};

export type ModuleKey =
  | "dashboard"
  | "properties"
  | "leads"
  | "contacts"
  | "sales"
  | "leasing"
  | "tenants"
  | "owners"
  | "maintenance"
  | "vendors"
  | "accounting"
  | "hr"
  | "reports"
  | "settings"
  | "documents"
  | "calendar"
  | "notifications"
  | "automation"
  | "ai";

/** Maps each ERP module/nav-section to its assigned accent color. */
export const MODULE_ACCENT: Record<ModuleKey, ColorKey> = {
  dashboard: "blue",
  properties: "emerald",
  leads: "cyan",
  contacts: "cyan",
  sales: "amber",
  leasing: "violet",
  tenants: "orange",
  owners: "purple",
  maintenance: "red",
  vendors: "rose",
  accounting: "green",
  hr: "teal",
  reports: "indigo",
  settings: "slate",
  documents: "slate",
  calendar: "slate",
  notifications: "slate",
  automation: "pink",
  ai: "pink",
};
