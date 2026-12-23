import "server-only";

import { requireProfile } from "@/lib/auth/dal";
import { isMissingColumn } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import type { Category, Website } from "@/features/websites/types";

const websiteSelect =
  "id, owner_id, category_id, url, domain, name, niche, language, country, description, monthly_traffic, domain_rating, metrics_source, verification_method, verification_token, verified_at, status, rejection_reason, accepts_guest_posts, accepts_link_inserts, preferred_rel, publisher_guidelines, image_url, created_at";

const websiteSelectFallback =
  "id, owner_id, category_id, url, domain, name, niche, language, country, description, monthly_traffic, domain_rating, metrics_source, verification_method, verification_token, verified_at, status, rejection_reason, accepts_guest_posts, accepts_link_inserts, preferred_rel, publisher_guidelines, created_at";

function withImageUrl(row: Omit<Website, "image_url"> & { image_url?: string | null }): Website {
  return { ...row, image_url: row.image_url ?? null };
}

export async function listOwnWebsites() {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const primary = await supabase
    .from("websites")
    .select(websiteSelect)
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  if (!primary.error) {
    return ((primary.data ?? []) as Website[]).map(withImageUrl);
  }
  if (!isMissingColumn(primary.error.message, "image_url")) {
    throw new Error(primary.error.message);
  }

  const fallback = await supabase
    .from("websites")
    .select(websiteSelectFallback)
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  if (fallback.error) {
    throw new Error(fallback.error.message);
  }

  return ((fallback.data ?? []) as Array<Omit<Website, "image_url">>).map(withImageUrl);
}

export async function getOwnWebsite(id: string) {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const primary = await supabase
    .from("websites")
    .select(websiteSelect)
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!primary.error) {
    return primary.data ? withImageUrl(primary.data as Website) : null;
  }
  if (!isMissingColumn(primary.error.message, "image_url")) {
    throw new Error(primary.error.message);
  }

  const fallback = await supabase
    .from("websites")
    .select(websiteSelectFallback)
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (fallback.error) {
    throw new Error(fallback.error.message);
  }

  return fallback.data
    ? withImageUrl(fallback.data as Omit<Website, "image_url">)
    : null;
}

export async function listCategories() {
  const supabase = await createClient();
  const activeQuery = await supabase
    .from("categories")
    .select("id, name, slug")
    .eq("active", true)
    .order("name");

  if (!activeQuery.error) {
    return (activeQuery.data ?? []) as Category[];
  }

  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug")
    .order("name");

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as Category[];
}
