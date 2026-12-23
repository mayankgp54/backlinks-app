import type { AdminListFilters } from "@/features/admin/types";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export function parseAdminFilters(
  searchParams: Record<string, string | string[] | undefined>,
): AdminListFilters {
  const pageValue = Number(first(searchParams.page) || "1");
  return {
    q: first(searchParams.q).trim().slice(0, 80),
    status: first(searchParams.status).trim(),
    page: Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1,
  };
}

export function adminQuery(
  path: string,
  filters: AdminListFilters,
  page = filters.page,
) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export function sanitizeSearch(value: string) {
  return value.replace(/[%_,()]/g, " ").trim();
}
