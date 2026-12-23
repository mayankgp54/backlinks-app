import "server-only";

import { requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { listOwnWebsites } from "@/features/websites/queries";
import { scoreMatch } from "@/features/matching/score";
import { listApprovedWebsitesByIds } from "@/features/marketplace/queries";
import type { MarketplaceWebsite } from "@/features/marketplace/types";

export async function getOwnMatchSite() {
  const websites = await listOwnWebsites();
  return websites.find((site) => site.status === "approved") ?? websites[0] ?? null;
}

export async function listFavoriteIds() {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("favorite_websites")
    .select("website_id")
    .eq("user_id", user.id);
  if (error) return [] as string[];
  return (data ?? []).map((row) => row.website_id as string);
}

export async function listFavoriteWebsites() {
  const ids = await listFavoriteIds();
  if (ids.length === 0) return [] as MarketplaceWebsite[];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("websites")
    .select(
      "id, owner_id, category_id, url, domain, name, niche, language, country, description, monthly_traffic, domain_rating, metrics_source, accepts_guest_posts, accepts_link_inserts, preferred_rel, publisher_guidelines, verified_at, created_at, categories(name, slug)",
    )
    .eq("status", "approved")
    .in("id", ids);
  if (error) return [] as MarketplaceWebsite[];
  return ((data ?? []) as Array<
    MarketplaceWebsite & {
      categories: MarketplaceWebsite["categories"] | MarketplaceWebsite["categories"][];
    }
  >).map((row) => ({
    ...row,
    categories: Array.isArray(row.categories)
      ? (row.categories[0] ?? null)
      : row.categories,
  }));
}

export async function listSavedSearches() {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saved_searches")
    .select("id, name, filters, alerts_enabled, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) return [];
  return data ?? [];
}

export async function listMatchAlerts() {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("match_alerts")
    .select("id, website_id, score, reasons, read_at, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) return [];
  const alerts = data ?? [];
  const websites = await listApprovedWebsitesByIds(
    alerts.map((alert) => alert.website_id as string),
  ).catch(() => [] as MarketplaceWebsite[]);
  const names = new Map(websites.map((website) => [website.id, website]));
  return alerts.map((alert) => ({
    ...alert,
    website: names.get(alert.website_id as string) ?? null,
  }));
}

export function attachMatchScores(
  websites: MarketplaceWebsite[],
  own: Awaited<ReturnType<typeof getOwnMatchSite>>,
) {
  return websites.map((website) => ({
    website,
    match: scoreMatch(own, website),
  }));
}
