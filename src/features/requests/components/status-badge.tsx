import { Badge } from "@/components/ui/badge";
import type { RequestStatus } from "@/features/requests/types";

const labels: Record<RequestStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  cancelled: "Cancelled",
  published: "Published",
  verified: "Verified",
  completed: "Completed",
  disputed: "Disputed",
};

const variants: Record<
  RequestStatus,
  "default" | "warning" | "success" | "error" | "primary"
> = {
  pending: "warning",
  accepted: "success",
  rejected: "error",
  cancelled: "default",
  published: "primary",
  verified: "success",
  completed: "success",
  disputed: "error",
};

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return <Badge variant={variants[status]}>{labels[status]}</Badge>;
}
