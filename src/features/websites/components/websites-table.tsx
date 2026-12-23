"use client";

import Link from "next/link";
import { Eye, Pencil } from "lucide-react";

import { DataTable } from "@/components/ui/data-table";
import { DeleteWebsiteButton } from "@/features/websites/components/delete-website-button";
import { WebsiteStatusBadge } from "@/features/websites/components/status-badge";
import type { Website } from "@/features/websites/types";

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground";

export function WebsitesTable({
  websites,
  initialVisible,
}: {
  websites: Website[];
  initialVisible?: string[];
}) {
  return (
    <DataTable
      tableId="websites"
      rows={websites}
      initialVisible={initialVisible}
      searchPlaceholder="Filter websites"
      columns={[
        {
          id: "name",
          header: "Name",
          sortable: true,
          value: (row) => row.name,
          cell: (row) => (
            <Link href={`/websites/${row.id}`} className="font-medium text-primary">
              {row.name}
            </Link>
          ),
        },
        {
          id: "domain",
          header: "Domain",
          sortable: true,
          value: (row) => row.domain,
          cell: (row) => row.domain,
        },
        {
          id: "niche",
          header: "Niche",
          sortable: true,
          value: (row) => row.niche,
          cell: (row) => row.niche ?? "—",
        },
        {
          id: "status",
          header: "Status",
          sortable: true,
          value: (row) => row.status,
          cell: (row) => <WebsiteStatusBadge status={row.status} />,
        },
        {
          id: "traffic",
          header: "Traffic",
          sortable: true,
          value: (row) => row.monthly_traffic,
          cell: (row) => row.monthly_traffic ?? "—",
        },
        {
          id: "actions",
          header: "Actions",
          value: () => "",
          cell: (row) => (
            <div className="flex items-center gap-1">
              <Link
                href={`/websites/${row.id}`}
                className={iconButtonClass}
                aria-label={`View listing for ${row.name}`}
                title="View listing"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href={`/websites/${row.id}/edit`}
                className={iconButtonClass}
                aria-label={`Edit ${row.name}`}
                title="Edit"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </Link>
              <DeleteWebsiteButton websiteId={row.id} websiteName={row.name} compact />
            </div>
          ),
        },
      ]}
    />
  );
}
