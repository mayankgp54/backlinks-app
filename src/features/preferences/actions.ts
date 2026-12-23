"use server";

import { revalidatePath } from "next/cache";

import { requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type {
  MarketplaceView,
  OnboardingState,
  ThemePreference,
} from "@/features/preferences/types";

async function upsertPreferences(
  patch: Record<string, unknown>,
): Promise<{ error?: string }> {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { error } = await supabase.from("user_preferences").upsert(
    {
      user_id: user.id,
      ...patch,
    },
    { onConflict: "user_id" },
  );

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/settings");
  revalidatePath("/marketplace");
  return {};
}

export async function saveThemeAction(theme: ThemePreference) {
  if (!["light", "dark", "system"].includes(theme)) {
    return { error: "Choose a valid theme." };
  }
  return upsertPreferences({ theme });
}

export async function saveSidebarAction(collapsed: boolean) {
  return upsertPreferences({ sidebar_collapsed: collapsed });
}

export async function saveMarketplaceViewAction(view: MarketplaceView) {
  if (view !== "grid" && view !== "list") {
    return { error: "Choose grid or list." };
  }
  return upsertPreferences({ marketplace_view: view });
}

export async function saveTableColumnsAction(
  tableId: string,
  columns: string[],
) {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_preferences")
    .select("table_columns")
    .eq("user_id", user.id)
    .maybeSingle();

  const current =
    data?.table_columns && typeof data.table_columns === "object"
      ? (data.table_columns as Record<string, string[]>)
      : {};

  return upsertPreferences({
    table_columns: { ...current, [tableId]: columns },
  });
}

export async function saveOnboardingAction(patch: OnboardingState) {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_preferences")
    .select("onboarding")
    .eq("user_id", user.id)
    .maybeSingle();

  const current =
    data?.onboarding && typeof data.onboarding === "object"
      ? (data.onboarding as OnboardingState)
      : {};

  return upsertPreferences({ onboarding: { ...current, ...patch } });
}
