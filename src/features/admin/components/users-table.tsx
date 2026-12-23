"use client";

import Link from "next/link";

import { DataTable } from "@/components/ui/data-table";
import type { AdminProfile } from "@/features/admin/types";
import { formatUtc } from "@/lib/format";

export function AdminUsersTable({ users }: { users: AdminProfile[] }) {
  return (
    <DataTable
      tableId="admin-users"
      rows={users}
      searchPlaceholder="Filter users"
      columns={[
        {
          id: "name",
          header: "Name",
          sortable: true,
          value: (row) => row.display_name ?? row.email,
          cell: (row) => row.display_name ?? row.email,
        },
        {
          id: "email",
          header: "Email",
          sortable: true,
          value: (row) => row.email,
          cell: (row) => row.email,
        },
        {
          id: "role",
          header: "Role",
          sortable: true,
          value: (row) => row.role,
          cell: (row) => row.role,
        },
        {
          id: "status",
          header: "Status",
          sortable: true,
          value: (row) => row.status,
          cell: (row) => row.status,
        },
        {
          id: "joined",
          header: "Joined",
          sortable: true,
          value: (row) => row.created_at,
          cell: (row) => formatUtc(row.created_at),
        },
        {
          id: "actions",
          header: "Actions",
          value: (row) => row.id,
          cell: (row) => (
            <Link
              href={`/admin/users/${row.id}`}
              className="text-sm font-medium text-primary"
            >
              View
            </Link>
          ),
        },
      ]}
    />
  );
}
