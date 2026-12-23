export const adminNavGroups = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Dashboard" }],
  },
  {
    label: "Members",
    items: [
      { href: "/admin/users", label: "Users" },
      { href: "/admin/websites", label: "Websites" },
      { href: "/admin/categories", label: "Categories" },
    ],
  },
  {
    label: "Exchange",
    items: [
      { href: "/admin/requests", label: "Requests" },
      { href: "/admin/links", label: "Links" },
      { href: "/admin/content", label: "Content review" },
    ],
  },
  {
    label: "Moderation",
    items: [
      { href: "/admin/reports", label: "Reports" },
      { href: "/admin/disputes", label: "Disputes" },
      { href: "/admin/flags", label: "Quality flags" },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/notifications", label: "Notifications" },
      { href: "/admin/settings", label: "Settings" },
      { href: "/admin/audit", label: "Audit log" },
    ],
  },
] as const;

export const adminNav: Array<{ href: string; label: string }> =
  adminNavGroups.flatMap((group) => [...group.items]);
