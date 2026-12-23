import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { AdminFilters } from "@/features/admin/components/admin-filters";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import { AdminUsersTable } from "@/features/admin/components/users-table";
import { parseAdminFilters } from "@/features/admin/params";
import { listAdminUsers } from "@/features/admin/queries";

export const metadata: Metadata = {
  title: "Admin users",
};

async function AdminUsersContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/users">["searchParams"];
}) {
  const filters = parseAdminFilters(await searchParams);
  const result = await listAdminUsers(filters);

  return (
    <>
      <PageHeader
        title="Users"
        description="Search accounts, then open a user to suspend or reactivate them."
      />
      <AdminFilters
        action="/admin/users"
        filters={filters}
        searchLabel="Search email or name"
        statuses={[
          { value: "active", label: "Active" },
          { value: "suspended", label: "Suspended" },
          { value: "banned", label: "Banned" },
        ]}
      />
      {result.users.length === 0 ? (
        <EmptyState
          title="No users found"
          description="Try a different search or status filter."
        />
      ) : (
        <AdminUsersTable users={result.users} />
      )}
      <AdminPagination
        path="/admin/users"
        filters={filters}
        pageCount={result.pageCount}
      />
    </>
  );
}

export default function AdminUsersPage({
  searchParams,
}: PageProps<"/admin/users">) {
  return (
    <Suspense fallback={<LoadingState label="Loading users" />}>
      <AdminUsersContent searchParams={searchParams} />
    </Suspense>
  );
}
