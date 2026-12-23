import "server-only";

import { requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export type AppNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  data: { requestId?: string; websiteId?: string } | null;
  read_at: string | null;
  created_at: string;
};

export async function listNotifications() {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, type, title, body, data, read_at, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as AppNotification[];
}

export async function countUnreadNotifications() {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .is("read_at", null);

  if (error) {
    throw new Error(error.message);
  }

  return count ?? 0;
}
