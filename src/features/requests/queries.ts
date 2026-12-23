import "server-only";

import { requireProfile } from "@/lib/auth/dal";
import { isMissingColumn } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import type {
  ConversationSummary,
  ExchangeRequest,
  RequestBox,
  RequestMessage,
  RequestParty,
  RequestWebsite,
} from "@/features/requests/types";

const requestSelect =
  "id, requester_id, recipient_id, requester_website_id, target_website_id, target_page_url, anchor_text, message, rel_value, placement_type, status, published_url, return_page_url, return_anchor_text, return_published_url, dispute_reason, dispute_opened_by, created_at, updated_at, requester_site:websites!exchange_requests_requester_website_id_fkey(id, name, domain, url), target_site:websites!exchange_requests_target_website_id_fkey(id, name, domain, url)";

const requestSelectFallback =
  "id, requester_id, recipient_id, requester_website_id, target_website_id, target_page_url, anchor_text, message, rel_value, placement_type, status, published_url, dispute_reason, dispute_opened_by, created_at, updated_at, requester_site:websites!exchange_requests_requester_website_id_fkey(id, name, domain, url), target_site:websites!exchange_requests_target_website_id_fkey(id, name, domain, url)";

type RequestRow = Omit<
  ExchangeRequest,
  "requester_site" | "target_site" | "requester_profile" | "recipient_profile"
> & {
  requester_site: RequestWebsite | RequestWebsite[] | null;
  target_site: RequestWebsite | RequestWebsite[] | null;
};

function firstSite(value: RequestWebsite | RequestWebsite[] | null) {
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

function normalizeRequest(
  row: RequestRow,
  profiles: Map<string, RequestParty>,
): ExchangeRequest {
  return {
    ...row,
    return_page_url: row.return_page_url ?? null,
    return_anchor_text: row.return_anchor_text ?? null,
    return_published_url: row.return_published_url ?? null,
    requester_site: firstSite(row.requester_site),
    target_site: firstSite(row.target_site),
    requester_profile: profiles.get(row.requester_id) ?? null,
    recipient_profile: profiles.get(row.recipient_id) ?? null,
  };
}

async function selectRequests(
  build: (
    select: string,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
) {
  const primary = await build(requestSelect);
  if (!primary.error) {
    return (primary.data ?? []) as RequestRow[] | RequestRow | null;
  }
  if (
    !isMissingColumn(primary.error.message, "return_page_url") &&
    !isMissingColumn(primary.error.message, "return_anchor_text") &&
    !isMissingColumn(primary.error.message, "return_published_url")
  ) {
    throw new Error(primary.error.message);
  }

  const fallback = await build(requestSelectFallback);
  if (fallback.error) {
    throw new Error(fallback.error.message);
  }
  return (fallback.data ?? []) as RequestRow[] | RequestRow | null;
}

async function loadPartyProfiles(ids: string[]) {
  const unique = [...new Set(ids.filter(Boolean))];
  const profiles = new Map<string, RequestParty>();
  if (unique.length === 0) return profiles;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("party_profiles", {
    p_ids: unique,
  });

  if (error || !data) {
    return profiles;
  }

  for (const row of data as RequestParty[]) {
    profiles.set(row.id, row);
  }
  return profiles;
}

async function hydrateRequests(rows: RequestRow[]) {
  const profiles = await loadPartyProfiles(
    rows.flatMap((row) => [row.requester_id, row.recipient_id]),
  );
  return rows.map((row) => normalizeRequest(row, profiles));
}

export async function listOwnApprovedWebsites() {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("websites")
    .select("id, name, domain, url")
    .eq("owner_id", user.id)
    .eq("status", "approved")
    .order("name");

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as RequestWebsite[];
}

export async function listRequests(box: RequestBox, status?: string) {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const data = await selectRequests((select) => {
    let next = supabase
      .from("exchange_requests")
      .select(select)
      .order("created_at", { ascending: false })
      .limit(50);

    if (box === "sent") {
      next = next.eq("requester_id", user.id);
    } else if (box === "received") {
      next = next.eq("recipient_id", user.id);
    } else {
      next = next.or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`);
    }

    if (
      status &&
      [
        "pending",
        "accepted",
        "rejected",
        "cancelled",
        "published",
        "verified",
        "completed",
        "disputed",
      ].includes(status)
    ) {
      next = next.eq("status", status);
    }

    return next;
  });

  return hydrateRequests((Array.isArray(data) ? data : []) as RequestRow[]);
}

export async function listOpenRequests() {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const data = await selectRequests((select) =>
    supabase
      .from("exchange_requests")
      .select(select)
      .in("status", ["pending", "accepted", "published", "verified", "disputed"])
      .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`)
      .order("updated_at", { ascending: false })
      .limit(50),
  );

  return hydrateRequests((Array.isArray(data) ? data : []) as RequestRow[]);
}

export async function listConversationRequests() {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const data = await selectRequests((select) =>
    supabase
      .from("exchange_requests")
      .select(select)
      .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`)
      .order("updated_at", { ascending: false })
      .limit(100),
  );

  return hydrateRequests((Array.isArray(data) ? data : []) as RequestRow[]);
}

export async function getRequest(id: string) {
  await requireProfile();
  const supabase = await createClient();
  const data = await selectRequests((select) =>
    supabase.from("exchange_requests").select(select).eq("id", id).maybeSingle(),
  );

  if (!data || Array.isArray(data)) return null;
  const [request] = await hydrateRequests([data as RequestRow]);
  return request ?? null;
}

export async function listMessages(requestId: string) {
  await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .select("id, request_id, sender_id, body, read_at, created_at")
    .eq("request_id", requestId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as RequestMessage[];
}

export async function listConversationSummaries(): Promise<
  ConversationSummary[]
> {
  const { user } = await requireProfile();
  const requests = await listConversationRequests();
  if (requests.length === 0) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .select("id, request_id, sender_id, body, read_at, created_at")
    .in(
      "request_id",
      requests.map((request) => request.id),
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const messages = (data ?? []) as RequestMessage[];
  const lastByRequest = new Map<string, RequestMessage>();
  const unreadByRequest = new Map<string, number>();
  const countByRequest = new Map<string, number>();

  for (const message of messages) {
    countByRequest.set(
      message.request_id,
      (countByRequest.get(message.request_id) ?? 0) + 1,
    );
    if (!lastByRequest.has(message.request_id)) {
      lastByRequest.set(message.request_id, message);
    }
    if (message.sender_id !== user.id && !message.read_at) {
      unreadByRequest.set(
        message.request_id,
        (unreadByRequest.get(message.request_id) ?? 0) + 1,
      );
    }
  }

  return requests.map((request) => ({
    ...request,
    last_message: lastByRequest.get(request.id) ?? null,
    unread_count: unreadByRequest.get(request.id) ?? 0,
    message_count: countByRequest.get(request.id) ?? 0,
  }));
}

export async function markConversationRead(requestId: string) {
  const { user } = await requireProfile();
  const supabase = await createClient();
  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("request_id", requestId)
    .neq("sender_id", user.id)
    .is("read_at", null);
}
