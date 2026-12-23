import type { Metadata } from "next";
import Link from "next/link";
import { Inbox } from "lucide-react";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { RequestCard } from "@/features/requests/components/request-card";
import { RequestsTable } from "@/features/requests/components/requests-table";
import { getUserPreferences } from "@/features/preferences/queries";
import { listRequests } from "@/features/requests/queries";
import type { RequestBox, RequestStatus } from "@/features/requests/types";
import { requireProfile } from "@/lib/auth/dal";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Requests",
};

const statuses: Array<{ value: RequestStatus | ""; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "accepted", label: "Accepted" },
  { value: "published", label: "Published" },
  { value: "verified", label: "Verified" },
  { value: "completed", label: "Completed" },
  { value: "disputed", label: "Disputed" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

function parseBox(value: string | string[] | undefined): RequestBox {
  const box = Array.isArray(value) ? value[0] : value;
  if (box === "sent" || box === "received") return box;
  return "all";
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function requestsHref(box: RequestBox, status: string) {
  const params = new URLSearchParams();
  if (box !== "all") params.set("box", box);
  if (status) params.set("status", status);
  const query = params.toString();
  return query ? `/requests?${query}` : "/requests";
}

async function RequestsContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { user } = await requireProfile();
  const params = await searchParams;
  const box = parseBox(params.box);
  const status = first(params.status);
  const [requests, preferences] = await Promise.all([
    listRequests(box, status),
    getUserPreferences(),
  ]);

  return (
    <>
      <PageHeader
        title="Requests"
        description="Review exchange agreements here. After a request is accepted, both owners publish their links. Use Chat for messages."
        actions={
          <>
            <Link
              href="/requests/board"
              className="inline-flex h-11 items-center rounded-lg border border-border px-4 text-sm font-medium"
            >
              Board
            </Link>
            <Link
              href="/marketplace"
              className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Find partners
            </Link>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {(
          [
            ["all", "All"],
            ["sent", "Sent"],
            ["received", "Received"],
          ] as const
        ).map(([value, label]) => (
          <Link
            key={value}
            href={requestsHref(value, status)}
            className={cn(
              "rounded-lg border px-3 py-2 text-sm font-medium",
              box === value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        {statuses.map((item) => (
          <Link
            key={item.label}
            href={requestsHref(box, item.value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium",
              status === item.value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>
      {requests.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
          title="No matching requests"
          description="Open an approved website in the marketplace and send a link exchange request."
          action={
            <Link
              href="/marketplace"
              className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Browse marketplace
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <RequestsTable
            requests={requests}
            userId={user.id}
            initialVisible={preferences.table_columns.requests}
          />
          <div className="grid gap-4">
            {requests.map((request) => (
              <RequestCard key={request.id} request={request} userId={user.id} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export default function RequestsPage({
  searchParams,
}: PageProps<"/requests">) {
  return (
    <Suspense fallback={<LoadingState label="Loading requests" />}>
      <RequestsContent searchParams={searchParams} />
    </Suspense>
  );
}
