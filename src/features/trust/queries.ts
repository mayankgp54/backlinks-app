import "server-only";

import { requireAdmin, requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { scoreTrust, type TrustResult, type TrustSnapshot } from "@/features/trust/score";

export async function getTrustResults(userIds: string[]) {
  await requireProfile();
  const unique = [...new Set(userIds.filter(Boolean))];
  const results = new Map<string, TrustResult>();
  if (unique.length === 0) return results;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("trust_snapshots", { p_ids: unique });
  if (error || !data) {
    for (const id of unique) results.set(id, scoreTrust(null));
    return results;
  }

  const snapshots = new Map(
    (data as TrustSnapshot[]).map((row) => [row.user_id, row]),
  );
  for (const id of unique) {
    results.set(id, scoreTrust(snapshots.get(id) ?? null));
  }
  return results;
}

export async function getTrustResult(userId: string) {
  const results = await getTrustResults([userId]);
  return results.get(userId) ?? scoreTrust(null);
}

export async function listAdminFlags() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trust_flags")
    .select(
      "id, user_id, website_id, kind, reason, status, review_note, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return [];
  return data ?? [];
}
