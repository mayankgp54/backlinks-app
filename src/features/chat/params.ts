export type ChatFilter = "all" | "open" | "closed" | "unread";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export function parseChatFilters(
  searchParams: Record<string, string | string[] | undefined>,
) {
  const filterValue = first(searchParams.filter);
  const filter: ChatFilter =
    filterValue === "open" || filterValue === "closed" || filterValue === "unread"
      ? filterValue
      : "all";

  return {
    q: first(searchParams.q).trim().slice(0, 80),
    filter,
  };
}

export function chatHref(filters: { q?: string; filter?: ChatFilter }) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.filter && filters.filter !== "all") {
    params.set("filter", filters.filter);
  }
  const query = params.toString();
  return query ? `/chat?${query}` : "/chat";
}
