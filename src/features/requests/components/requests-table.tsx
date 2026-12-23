"use client";

import Link from "next/link";

import { DataTable } from "@/components/ui/data-table";
import { RequestStatusBadge } from "@/features/requests/components/status-badge";
import { partnerParty, partyName, placementLabel } from "@/features/requests/party";
import type { ExchangeRequest } from "@/features/requests/types";
import { formatUtc } from "@/lib/format";

export function RequestsTable({
  requests,
  userId,
  initialVisible,
}: {
  requests: ExchangeRequest[];
  userId: string;
  initialVisible?: string[];
}) {
  return (
    <DataTable
      tableId="requests"
      rows={requests}
      initialVisible={initialVisible}
      searchPlaceholder="Filter requests"
      columns={[
        {
          id: "anchor",
          header: "Anchor",
          sortable: true,
          value: (row) => row.anchor_text,
          cell: (row) => (
            <Link href={`/requests/${row.id}`} className="font-medium text-primary">
              {row.anchor_text}
            </Link>
          ),
        },
        {
          id: "partner",
          header: "Partner",
          sortable: true,
          value: (row) => partyName(partnerParty(row, userId)),
          cell: (row) => partyName(partnerParty(row, userId)),
        },
        {
          id: "sites",
          header: "Websites",
          sortable: true,
          value: (row) =>
            `${row.requester_site?.domain ?? ""} ${row.target_site?.domain ?? ""}`,
          cell: (row) =>
            `${row.requester_site?.domain ?? "—"} → ${row.target_site?.domain ?? "—"}`,
        },
        {
          id: "placement",
          header: "Placement",
          sortable: true,
          value: (row) => placementLabel(row.placement_type),
          cell: (row) => placementLabel(row.placement_type),
        },
        {
          id: "status",
          header: "Status",
          sortable: true,
          value: (row) => row.status,
          cell: (row) => <RequestStatusBadge status={row.status} />,
        },
        {
          id: "created",
          header: "Created",
          sortable: true,
          value: (row) => row.created_at,
          cell: (row) => formatUtc(row.created_at),
        },
      ]}
    />
  );
}
