import { Badge } from "@/components/ui/badge";
import type { TrustResult } from "@/features/trust/score";

export function TrustBadge({ trust }: { trust: TrustResult }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Badge variant={trust.score >= 70 ? "success" : trust.score >= 40 ? "warning" : "default"}>
        Trust {trust.score}
      </Badge>
      {trust.verifiedAccount ? <Badge variant="primary">Verified account</Badge> : null}
    </span>
  );
}
