import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SiteLink } from "@/components/ui/site-link";
import { RequestStatusBadge } from "@/features/requests/components/status-badge";
import {
  ownSite,
  partnerParty,
  partnerSite,
  partyName,
  placementLabel,
} from "@/features/requests/party";
import type { ExchangeRequest } from "@/features/requests/types";
import { formatUtc } from "@/lib/format";

export function RequestCard({
  request,
  userId,
}: {
  request: ExchangeRequest;
  userId: string;
}) {
  const outgoing = request.requester_id === userId;
  const partner = partnerParty(request, userId);
  const yours = ownSite(request, userId);
  const theirs = partnerSite(request, userId);

  return (
    <Card className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {outgoing ? "Sent request" : "Received request"}
          </p>
          <Link
            href={`/requests/${request.id}`}
            className="mt-1 block text-lg font-semibold text-foreground hover:text-primary"
          >
            {request.anchor_text}
          </Link>
          <p className="mt-1 text-sm text-muted-foreground">
            With {partyName(partner)} · {formatUtc(request.created_at)}
          </p>
        </div>
        <RequestStatusBadge status={request.status} />
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">
            Your website
          </dt>
          <dd className="mt-1 text-sm">
            <SiteLink name={yours?.name} url={yours?.url} domain={yours?.domain} />
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">
            Partner website
          </dt>
          <dd className="mt-1 text-sm">
            <SiteLink
              name={theirs?.name}
              url={theirs?.url}
              domain={theirs?.domain}
            />
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">
            Target page
          </dt>
          <dd className="mt-1 break-all text-sm">{request.target_page_url}</dd>
        </div>
        {request.return_page_url ? (
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">
              Return page
            </dt>
            <dd className="mt-1 break-all text-sm">{request.return_page_url}</dd>
          </div>
        ) : null}
      </dl>
      <div className="flex flex-wrap gap-2">
        <Badge>{placementLabel(request.placement_type)}</Badge>
        <Badge variant="warning">{request.rel_value}</Badge>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/requests/${request.id}`}>
          <Button size="sm">Open request</Button>
        </Link>
        <Link href={`/chat/${request.id}`}>
          <Button size="sm" variant="secondary">
            Open chat
          </Button>
        </Link>
      </div>
    </Card>
  );
}
