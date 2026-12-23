import { Badge } from "@/components/ui/badge";
import type { WebsiteStatus } from "@/features/websites/types";

const labels: Record<WebsiteStatus, string> = {
  unverified: "Unverified",
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
};

const variants: Record<
  WebsiteStatus,
  "default" | "warning" | "success" | "error"
> = {
  unverified: "default",
  pending: "warning",
  approved: "success",
  rejected: "error",
};

export function WebsiteStatusBadge({ status }: { status: WebsiteStatus }) {
  return <Badge variant={variants[status]}>{labels[status]}</Badge>;
}
