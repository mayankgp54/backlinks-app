import Link from "next/link";

import { RequestStatusBadge } from "@/features/requests/components/status-badge";
import { partnerParty, partyName } from "@/features/requests/party";
import type { ExchangeRequest, RequestStatus } from "@/features/requests/types";
import { Card } from "@/components/ui/card";

const columns: RequestStatus[] = [
  "pending",
  "accepted",
  "published",
  "verified",
  "completed",
  "disputed",
];

export function KanbanBoard({
  requests,
  userId,
}: {
  requests: ExchangeRequest[];
  userId: string;
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      {columns.map((status) => {
        const items = requests.filter((request) => request.status === status);
        return (
          <Card key={status} className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold capitalize">{status}</h2>
              <span className="text-xs text-muted-foreground">{items.length}</span>
            </div>
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">No requests</p>
            ) : (
              items.map((request) => (
                <Link
                  key={request.id}
                  href={`/requests/${request.id}`}
                  className="block rounded-xl border border-border px-3 py-3 hover:bg-muted"
                >
                  <p className="font-medium">{request.anchor_text}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {partyName(partnerParty(request, userId))}
                  </p>
                  <div className="mt-2">
                    <RequestStatusBadge status={request.status} />
                  </div>
                </Link>
              ))
            )}
          </Card>
        );
      })}
    </div>
  );
}
