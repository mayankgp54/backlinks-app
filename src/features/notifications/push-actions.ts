"use server";

import { requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export async function savePushSubscriptionAction(input: {
  endpoint: string;
  p256dh: string;
  auth: string;
}) {
  const { user } = await requireProfile();
  if (!input.endpoint || !input.p256dh || !input.auth) {
    return { error: "The browser push subscription is incomplete." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: user.id,
      endpoint: input.endpoint,
      p256dh: input.p256dh,
      auth: input.auth,
    },
    { onConflict: "endpoint" },
  );

  if (error) {
    return { error: error.message };
  }

  await supabase
    .from("profiles")
    .update({ push_notifications: true })
    .eq("id", user.id);

  return { success: "Browser notifications are on." };
}

export async function removePushSubscriptionAction(endpoint?: string) {
  const { user } = await requireProfile();
  const supabase = await createClient();
  let query = supabase.from("push_subscriptions").delete().eq("user_id", user.id);
  if (endpoint) {
    query = query.eq("endpoint", endpoint);
  }
  const { error } = await query;
  if (error) {
    return { error: error.message };
  }
  return { success: "Browser notifications are off." };
}
