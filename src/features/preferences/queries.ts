import "server-only";

import { requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import {
  defaultPreferences,
  type UserPreferences,
} from "@/features/preferences/types";

export async function getUserPreferences(): Promise<UserPreferences> {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_preferences")
    .select(
      "user_id, theme, sidebar_collapsed, marketplace_view, table_columns, onboarding",
    )
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) {
    return { user_id: user.id, ...defaultPreferences };
  }

  return {
    user_id: data.user_id,
    theme: data.theme === "light" || data.theme === "dark" ? data.theme : "system",
    sidebar_collapsed: Boolean(data.sidebar_collapsed),
    marketplace_view: data.marketplace_view === "list" ? "list" : "grid",
    table_columns:
      data.table_columns && typeof data.table_columns === "object"
        ? (data.table_columns as Record<string, string[]>)
        : {},
    onboarding:
      data.onboarding && typeof data.onboarding === "object"
        ? (data.onboarding as UserPreferences["onboarding"])
        : {},
  };
}
