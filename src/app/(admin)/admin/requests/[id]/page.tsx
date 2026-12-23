import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { RequestCancelForm } from "@/features/admin/components/request-cancel-form";
import { getAdminRequest } from "@/features/admin/queries";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Request detail",
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function RequestDetailContent({
  params,
}: {
  params: PageProps<"/admin/requests/[id]">["params"];
}) {
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();
  const detail = await getAdminRequest(id);
  if (!detail) notFound();
  const { request, events } = detail;
  const canCancel = [
    "pending",
    "accepted",
    "published",
    "verified",
    "disputed",
  ].includes(request.status);

  return (
    <>
      <PageHeader title={request.anchor_text} description={request.status} />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge>{request.status}</Badge>
            <Badge>{request.rel_value}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {request.requester_site?.domain ?? "Requester"} →{" "}
            {request.target_site?.domain ?? "Target"}
          </p>
          <p className="text-sm">
            Requester: {request.requester?.email ?? "—"}
          </p>
          <p className="text-sm">
            Publisher: {request.recipient?.email ?? "—"}
          </p>
          {request.message ? (
            <p className="text-sm leading-6">{request.message}</p>
          ) : null}
          {request.published_url ? (
            <a
              href={request.published_url}
              className="text-sm font-medium text-primary"
              target="_blank"
              rel="noopener noreferrer"
            >
              Publisher page
            </a>
          ) : null}
          {request.return_published_url ? (
            <a
              href={request.return_published_url}
              className="block text-sm font-medium text-primary"
              target="_blank"
              rel="noopener noreferrer"
            >
              Return page
            </a>
          ) : null}
          <Link href="/admin/requests" className="text-sm font-medium text-primary">
            Back to requests
          </Link>
        </Card>
        <div className="space-y-4">
          <Card>
            <h2 className="mb-4 text-lg font-semibold">Status history</h2>
            {events.length === 0 ? (
              <p className="text-sm text-muted-foreground">No status events yet.</p>
            ) : (
              <ol className="space-y-3">
                {events.map((event) => (
                  <li key={event.id} className="text-sm">
                    <p className="font-medium">
                      {event.from_status ?? "created"} → {event.to_status}
                    </p>
                    <p className="text-muted-foreground">{formatUtc(event.created_at)}</p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
          {canCancel ? (
            <Card>
              <h2 className="mb-4 text-lg font-semibold">Cancel request</h2>
              <RequestCancelForm requestId={request.id} />
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}

export default function AdminRequestDetailPage({
  params,
}: PageProps<"/admin/requests/[id]">) {
  return (
    <Suspense fallback={<LoadingState label="Loading request" />}>
      <RequestDetailContent params={params} />
    </Suspense>
  );
}
