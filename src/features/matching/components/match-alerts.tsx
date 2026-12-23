"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { markMatchAlertReadAction } from "@/features/matching/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatUtc } from "@/lib/format";

export function MatchAlertsList({
  alerts,
}: {
  alerts: Array<{
    id: string;
    website_id: string;
    score: number;
    reasons: string[] | null;
    read_at: string | null;
    created_at: string;
    website: { id: string; name: string; domain: string } | null;
  }>;
}) {
  const router = useRouter();

  if (alerts.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No match alerts yet. Save a marketplace search to get notified when a
        newly approved site matches it.
      </p>
    );
  }

  return (
    <div className="grid gap-4">
      {alerts.map((alert) => (
        <Card key={alert.id}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">
                  {alert.website?.name ?? "Approved website"}
                </p>
                <Badge variant="success">{alert.score}% match</Badge>
                {!alert.read_at ? <Badge variant="primary">New</Badge> : null}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {alert.website?.domain ?? "Listing"} · {formatUtc(alert.created_at)}
              </p>
              {alert.reasons?.length ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  {alert.reasons.join(" · ")}
                </p>
              ) : null}
              <Link
                href={`/marketplace/${alert.website_id}`}
                className="mt-2 inline-block text-sm font-medium text-primary"
              >
                Open listing
              </Link>
            </div>
            {!alert.read_at ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  await markMatchAlertReadAction(alert.id);
                  router.refresh();
                }}
              >
                Mark read
              </Button>
            ) : null}
          </div>
        </Card>
      ))}
    </div>
  );
}
