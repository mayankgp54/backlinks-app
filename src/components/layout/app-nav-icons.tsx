import {
  BarChart3,
  Bell,
  Globe,
  Inbox,
  LayoutDashboard,
  Link2,
  MessageSquare,
  Settings,
  Shield,
  Store,
  User,
} from "lucide-react";

import type { AppNavIcon } from "@/config/navigation";

const icons = {
  layoutDashboard: LayoutDashboard,
  user: User,
  globe: Globe,
  store: Store,
  inbox: Inbox,
  messageSquare: MessageSquare,
  link: Link2,
  bell: Bell,
  settings: Settings,
  shield: Shield,
  chart: BarChart3,
} as const;

export function AppNavIcon({
  name,
  className,
}: {
  name: AppNavIcon;
  className?: string;
}) {
  const Icon = icons[name];
  return <Icon className={className} aria-hidden="true" />;
}
