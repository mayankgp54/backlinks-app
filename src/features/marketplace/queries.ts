import "server-only";

import { requireProfile } from "@/lib/auth/dal";
import { isMissingColumn } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { isUuid, sanitizeSearch } from "@/features/marketplace/params";
import type {
  MarketplaceFilters,
  MarketplaceWebsite,
} from "@/features/marketplace/types";

const PAGE_SIZE = 12;

const marketplaceSelect =
  "id, owner_id, category_id, url, domain, name, niche, language, country, description, monthly_traffic, domain_rating, metrics_source, accepts_guest_posts, accepts_link_inserts, preferred_rel, publisher_guidelines, image_url, verified_at, created_at, categories(name, slug)";

const marketplaceSelectFallback =
  "id, owner_id, category_id, url, domain, name, niche, language, country, description, monthly_traffic, domain_rating, metrics_source, accepts_guest_posts, accepts_link_inserts, preferred_rel, publisher_guidelines, verified_at, created_at, categories(name, slug)";

type MarketplaceRow = MarketplaceWebsite & {
  categories: MarketplaceWebsite["categories"] | MarketplaceWebsite["categories"][];
};

function normalizeWebsite(row: MarketplaceRow): MarketplaceWebsite {
  const categories = Array.isArray(row.categories)
    ? (row.categories[0] ?? null)
    : row.categories;
  return { ...row, image_url: row.image_url ?? null, categories };
}

export async function searchMarketplace(filters: MarketplaceFilters) {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const from = (filters.page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  async function run(select: string) {
    let query = supabase
      .from("websites")
      .select(select, { count: "exact" })
      .eq("status", "approved");

    const search = sanitizeSearch(filters.q);
    if (search) {
      query = query.or(
        `name.ilike.%${search}%,domain.ilike.%${search}%,niche.ilike.%${search}%,description.ilike.%${search}%`,
      );
    }
    if (filters.category) {
      if (!isUuid(filters.category)) {
        return {
          data: [] as MarketplaceRow[],
          error: null,
          count: 0,
          emptyCategory: true,
        };
      }
      query = query.eq("category_id", filters.category);
    }
    if (filters.language) {
      query = query.eq("language", filters.language);
    }
    if (filters.country) {
      query = query.eq("country", filters.country);
    }

    const minTraffic = Number(filters.minTraffic);
    if (filters.minTraffic && Number.isInteger(minTraffic) && minTraffic >= 0) {
      query = query.gte("monthly_traffic", minTraffic);
    }

    const minRating = Number(filters.minRating);
    if (filters.minRating && Number.isInteger(minRating) && minRating >= 0) {
      query = query.gte("domain_rating", minRating);
    }
    if (filters.placement === "guest_post") {
      query = query.eq("accepts_guest_posts", true);
    }
    if (filters.placement === "link_insert") {
      query = query.eq("accepts_link_inserts", true);
    }
    if (filters.preferredRel === "sponsored" || filters.preferredRel === "nofollow") {
      query = query.in("preferred_rel", [filters.preferredRel, "either"]);
    }
    if (filters.hideOwn) {
      query = query.neq("owner_id", user.id);
    }

    if (filters.sort === "traffic") {
      query = query.order("monthly_traffic", { ascending: false, nullsFirst: false });
    } else if (filters.sort === "rating") {
      query = query.order("domain_rating", { ascending: false, nullsFirst: false });
    } else if (filters.sort === "name") {
      query = query.order("name", { ascending: true });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    const result = await query.range(from, to);
    return {
      data: (result.data ?? []) as unknown as MarketplaceRow[],
      error: result.error,
      count: result.count,
      emptyCategory: false,
    };
  }

  let result = await run(marketplaceSelect);
  if (result.emptyCategory) {
    return {
      websites: [],
      total: 0,
      pageSize: PAGE_SIZE,
      pageCount: 1,
    };
  }
  if (result.error && isMissingColumn(result.error.message, "image_url")) {
    result = await run(marketplaceSelectFallback);
  }
  if (result.error) {
    throw new Error(result.error.message);
  }

  const total = result.count ?? 0;
  return {
    websites: result.data.map(normalizeWebsite),
    total,
    pageSize: PAGE_SIZE,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getApprovedWebsite(id: string) {
  await requireProfile();
  if (!isUuid(id)) {
    return null;
  }
  const supabase = await createClient();
  const primary = await supabase
    .from("websites")
    .select(marketplaceSelect)
    .eq("id", id)
    .eq("status", "approved")
    .maybeSingle();

  const result =
    primary.error && isMissingColumn(primary.error.message, "image_url")
      ? await supabase
          .from("websites")
          .select(marketplaceSelectFallback)
          .eq("id", id)
          .eq("status", "approved")
          .maybeSingle()
      : primary;

  if (result.error) {
    throw new Error(result.error.message);
  }

  if (!result.data) return null;
  return normalizeWebsite(result.data as unknown as MarketplaceRow);
}

export async function listApprovedWebsitesByIds(ids: string[], limit = 50) {
  await requireProfile();
  const unique = [...new Set(ids.filter((id) => isUuid(id)))].slice(0, limit);
  if (unique.length === 0) return [] as MarketplaceWebsite[];

  const supabase = await createClient();
  const primary = await supabase
    .from("websites")
    .select(marketplaceSelect)
    .eq("status", "approved")
    .in("id", unique);

  const result =
    primary.error && isMissingColumn(primary.error.message, "image_url")
      ? await supabase
          .from("websites")
          .select(marketplaceSelectFallback)
          .eq("status", "approved")
          .in("id", unique)
      : primary;

  if (result.error) {
    throw new Error(result.error.message);
  }

  const websites = ((result.data ?? []) as unknown as MarketplaceRow[]).map(
    normalizeWebsite,
  );

  return unique
    .map((id) => websites.find((website) => website.id === id))
    .filter((website): website is MarketplaceWebsite => Boolean(website));
}
