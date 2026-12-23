import "server-only";

import { listOwnLinks } from "@/features/links/queries";
import { requireAdmin, requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export async function getMemberAnalytics() {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const [{ data: requests }, links] = await Promise.all([
    supabase
      .from("exchange_requests")
      .select("id, status, created_at")
      .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`),
    listOwnLinks(),
  ]);

  const requestRows = requests ?? [];
  const accepted = requestRows.filter((row) =>
    ["accepted", "published", "verified", "completed"].includes(row.status),
  ).length;
  const linkRows = links.map((link) => ({
    id: link.id,
    is_live: link.is_live,
    created_at: link.created_at,
    request_id: link.request_id,
  }));

  return {
    requestCount: requestRows.length,
    acceptanceRate:
      requestRows.length === 0 ? 0 : Math.round((accepted / requestRows.length) * 100),
    liveLinks: linkRows.filter((link) => link.is_live).length,
    lostLinks: linkRows.filter((link) => !link.is_live).length,
    requests: requestRows,
    links: linkRows,
  };
}

export async function getAdminAnalytics() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: requests }, { data: links }] = await Promise.all([
    supabase.from("exchange_requests").select("id, status, created_at"),
    supabase.from("links").select("id, is_live, created_at"),
  ]);
  const requestRows = requests ?? [];
  const accepted = requestRows.filter((row) =>
    ["accepted", "published", "verified", "completed"].includes(row.status),
  ).length;
  return {
    requestCount: requestRows.length,
    acceptanceRate:
      requestRows.length === 0 ? 0 : Math.round((accepted / requestRows.length) * 100),
    liveLinks: (links ?? []).filter((link) => link.is_live).length,
    lostLinks: (links ?? []).filter((link) => !link.is_live).length,
    requests: requestRows,
    links: links ?? [],
  };
}

export function toCsv(rows: Array<Record<string, string | number | boolean | null>>) {
  if (rows.length === 0) return "id\n";
  const headers = Object.keys(rows[0]);
  const escape = (value: string | number | boolean | null) => {
    const text = value == null ? "" : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  };
  return [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => escape(row[header] ?? "")).join(",")),
  ].join("\n");
}
