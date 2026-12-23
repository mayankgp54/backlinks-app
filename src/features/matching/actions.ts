"use server";

import { revalidatePath } from "next/cache";

import { requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { MarketplaceFilters } from "@/features/marketplace/types";

export async function toggleFavoriteAction(websiteId: string) {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("favorite_websites")
    .select("website_id")
    .eq("user_id", user.id)
    .eq("website_id", websiteId)
    .maybeSingle();

  if (data) {
    await supabase
      .from("favorite_websites")
      .delete()
      .eq("user_id", user.id)
      .eq("website_id", websiteId);
  } else {
    await supabase.from("favorite_websites").insert({
      user_id: user.id,
      website_id: websiteId,
    });
  }

  revalidatePath("/marketplace");
  revalidatePath("/marketplace/favorites");
  return {};
}

export async function saveSearchAction(name: string, filters: MarketplaceFilters) {
  const { user } = await requireProfile();
  const trimmed = name.trim();
  if (trimmed.length < 2) return { error: "Enter a name for this search." };

  const supabase = await createClient();
  const { error } = await supabase.from("saved_searches").insert({
    user_id: user.id,
    name: trimmed,
    filters,
    alerts_enabled: true,
  });
  if (error) return { error: error.message };
  revalidatePath("/marketplace");
  return {};
}

export async function deleteSavedSearchAction(id: string) {
  const { user } = await requireProfile();
  const supabase = await createClient();
  await supabase.from("saved_searches").delete().eq("id", id).eq("user_id", user.id);
  revalidatePath("/marketplace");
  return {};
}

export async function markMatchAlertReadAction(id: string) {
  const { user } = await requireProfile();
  const supabase = await createClient();
  await supabase
    .from("match_alerts")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  revalidatePath("/marketplace");
  revalidatePath("/marketplace/alerts");
  return {};
}
