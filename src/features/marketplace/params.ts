import type { MarketplaceFilters, MarketplaceSort } from "@/features/marketplace/types";

const sorts: MarketplaceSort[] = ["newest", "traffic", "rating", "name"];

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export function parseMarketplaceFilters(
  searchParams: Record<string, string | string[] | undefined>,
): MarketplaceFilters {
  const sortValue = first(searchParams.sort);
  const pageValue = Number(first(searchParams.page) || "1");

  return {
    q: first(searchParams.q).trim().slice(0, 80),
    category: first(searchParams.category).trim(),
    language: first(searchParams.language).trim(),
    country: first(searchParams.country).trim(),
    minTraffic: first(searchParams.minTraffic).trim(),
    minRating: first(searchParams.minRating).trim(),
    placement: first(searchParams.placement).trim(),
    preferredRel: first(searchParams.preferredRel).trim(),
    hideOwn: first(searchParams.hideOwn) === "1",
    sort: sorts.includes(sortValue as MarketplaceSort)
      ? (sortValue as MarketplaceSort)
      : "newest",
    page: Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1,
  };
}

export function marketplaceQuery(
  filters: MarketplaceFilters,
  page = filters.page,
) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.language) params.set("language", filters.language);
  if (filters.country) params.set("country", filters.country);
  if (filters.minTraffic) params.set("minTraffic", filters.minTraffic);
  if (filters.minRating) params.set("minRating", filters.minRating);
  if (filters.placement) params.set("placement", filters.placement);
  if (filters.preferredRel) params.set("preferredRel", filters.preferredRel);
  if (filters.hideOwn) params.set("hideOwn", "1");
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/marketplace?${query}` : "/marketplace";
}

export function sanitizeSearch(value: string) {
  return value.replace(/[%_,()]/g, " ").replace(/\s+/g, " ").trim();
}

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
