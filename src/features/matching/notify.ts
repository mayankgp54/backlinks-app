import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { notifyUser } from "@/features/notifications/notify";
import { scoreMatch, websiteMatchesFilters } from "@/features/matching/score";

export async function notifySavedSearchMatches(website: {
  id: string;
  owner_id: string;
  name: string;
  domain: string;
  niche: string | null;
  description: string | null;
  category_id: string | null;
  language: string;
  country: string;
  monthly_traffic: number | null;
  domain_rating: number | null;
  metrics_source: "self_reported" | "api";
  verified_at: string | null;
}) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;

  const admin = createAdminClient();
  const { data: searches } = await admin
    .from("saved_searches")
    .select("id, user_id, name, filters, alerts_enabled")
    .eq("alerts_enabled", true);

  const ownerIds = [
    ...new Set((searches ?? []).map((search) => search.user_id as string)),
  ];
  const { data: ownerSites } = ownerIds.length
    ? await admin
        .from("websites")
        .select(
          "owner_id, niche, language, country, category_id, monthly_traffic, domain_rating, metrics_source, verified_at, status",
        )
        .in("owner_id", ownerIds)
        .eq("status", "approved")
    : { data: [] };

  const siteByOwner = new Map<
    string,
    {
      niche: string | null;
      language: string;
      country: string;
      category_id: string | null;
      monthly_traffic: number | null;
      domain_rating: number | null;
      metrics_source: "self_reported" | "api";
      verified_at: string | null;
    }
  >();
  for (const site of ownerSites ?? []) {
    if (!siteByOwner.has(site.owner_id)) {
      siteByOwner.set(site.owner_id, site);
    }
  }

  for (const search of searches ?? []) {
    if (search.user_id === website.owner_id) continue;
    const filters =
      search.filters && typeof search.filters === "object"
        ? (search.filters as Record<string, unknown>)
        : {};
    if (!websiteMatchesFilters(website, filters)) continue;

    const own = siteByOwner.get(search.user_id) ?? null;
    const match = scoreMatch(own, website);
    await admin.from("match_alerts").insert({
      user_id: search.user_id,
      saved_search_id: search.id,
      website_id: website.id,
      score: match.score,
      reasons: match.reasons,
    });
    await notifyUser({
      userId: search.user_id,
      type: "match_alert",
      title: "New marketplace match",
      body: `${website.name} matches your saved search “${search.name}”.`,
      data: { websiteId: website.id },
    });
  }
}
