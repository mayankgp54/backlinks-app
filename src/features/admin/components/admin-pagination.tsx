import Link from "next/link";

import { adminQuery } from "@/features/admin/params";
import type { AdminListFilters } from "@/features/admin/types";

export function AdminPagination({
  path,
  filters,
  pageCount,
}: {
  path: string;
  filters: AdminListFilters;
  pageCount: number;
}) {
  if (pageCount <= 1) return null;

  const previous = Math.max(1, filters.page - 1);
  const next = Math.min(pageCount, filters.page + 1);

  return (
    <nav
      className="mt-6 flex items-center justify-between gap-3"
      aria-label="Admin pagination"
    >
      {filters.page > 1 ? (
        <Link
          href={adminQuery(path, filters, previous)}
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium"
        >
          Previous
        </Link>
      ) : (
        <span className="text-sm text-muted-foreground">Previous</span>
      )}
      <p className="text-sm text-muted-foreground">
        Page {filters.page} of {pageCount}
      </p>
      {filters.page < pageCount ? (
        <Link
          href={adminQuery(path, filters, next)}
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium"
        >
          Next
        </Link>
      ) : (
        <span className="text-sm text-muted-foreground">Next</span>
      )}
    </nav>
  );
}
