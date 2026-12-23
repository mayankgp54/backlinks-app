"use client";

import Link from "next/link";

import { DataTable } from "@/components/ui/data-table";
import type { DetailedLink } from "@/features/links/types";
import { formatUtc } from "@/lib/format";

export function LinksTable({
  links,
  initialVisible,
}: {
  links: DetailedLink[];
  initialVisible?: string[];
}) {
  return (
    <DataTable
      tableId="links"
      rows={links}
      initialVisible={initialVisible}
      searchPlaceholder="Filter links"
      columns={[
        {
          id: "direction",
          header: "Side",
          sortable: true,
          value: (row) => (row.direction === "return" ? "Return" : "Publisher"),
          cell: (row) => (row.direction === "return" ? "Return" : "Publisher"),
        },
        {
          id: "anchor",
          header: "Anchor",
          sortable: true,
          value: (row) => row.anchor_text,
          cell: (row) => (
            <Link href={`/links/${row.id}`} className="font-medium text-primary">
              {row.anchor_text}
            </Link>
          ),
        },
        {
          id: "page",
          header: "Published page",
          sortable: true,
          value: (row) => row.page_url,
          cell: (row) => <span className="break-all">{row.page_url}</span>,
        },
        {
          id: "rel",
          header: "Agreed rel",
          sortable: true,
          value: (row) => row.agreed_rel,
          cell: (row) => row.agreed_rel,
        },
        {
          id: "live",
          header: "Live",
          sortable: true,
          value: (row) => (row.is_live ? "Live" : "Needs attention"),
          cell: (row) => (row.is_live ? "Live" : "Needs attention"),
        },
        {
          id: "checked",
          header: "Last checked",
          sortable: true,
          value: (row) => row.last_checked_at,
          cell: (row) => formatUtc(row.last_checked_at),
        },
      ]}
    />
  );
}
