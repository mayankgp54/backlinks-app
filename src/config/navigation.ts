export const publicNav = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/guidelines", label: "Guidelines" },
  { href: "/contact", label: "Contact" },
] as const;

export const publicFooterNav = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/guidelines", label: "Guidelines" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
] as const;

export type AppNavIcon =
  | "layoutDashboard"
  | "globe"
  | "store"
  | "inbox"
  | "messageSquare"
  | "link"
  | "bell"
  | "user"
  | "settings"
  | "shield"
  | "chart";

export type AppNavItem = {
  href: string;
  label: string;
  icon: AppNavIcon;
};

export const appNavGroups: Array<{ label: string; items: AppNavItem[] }> = [
  {
    label: "Overview",
    items: [{ href: "/dashboard", label: "Dashboard", icon: "layoutDashboard" }],
  },
  {
    label: "Sites",
    items: [
      { href: "/websites", label: "My websites", icon: "globe" },
      { href: "/marketplace", label: "Marketplace", icon: "store" },
    ],
  },
  {
    label: "Exchange",
    items: [
      { href: "/requests", label: "Requests", icon: "inbox" },
      { href: "/chat", label: "Chats", icon: "messageSquare" },
      { href: "/links", label: "Active links", icon: "link" },
      { href: "/analytics", label: "Analytics", icon: "chart" },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/profile", label: "Profile", icon: "user" },
      { href: "/settings", label: "Settings", icon: "settings" },
    ],
  },
];

export const appNav = appNavGroups.flatMap((group) => group.items);

export const adminNav: AppNavItem[] = [
  { href: "/admin", label: "Admin", icon: "shield" },
];

