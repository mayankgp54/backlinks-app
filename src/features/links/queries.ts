import "server-only";

import { requireProfile } from "@/lib/auth/dal";
import { isMissingColumn } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import type { RequestParty, RequestWebsite } from "@/features/requests/types";
import type {
  DetailedLink,
  LinkCheck,
  LinkRequestSummary,
  PublishedLink,
} from "@/features/links/types";

const linkSelect =
  "id, request_id, publisher_website_id, page_url, target_url, anchor_text, agreed_rel, last_rel, is_live, last_checked_at, created_at, direction";

const linkSelectFallback =
  "id, request_id, publisher_website_id, page_url, target_url, anchor_text, agreed_rel, last_rel, is_live, last_checked_at, created_at";

const detailedLinkSelect = `${linkSelect}, publisher_site:websites!links_publisher_website_id_fkey(id, name, domain, url), request:exchange_requests!links_request_id_fkey(id, status, requester_id, recipient_id, placement_type, rel_value, target_page_url, published_url, requester_site:websites!exchange_requests_requester_website_id_fkey(id, name, domain, url), target_site:websites!exchange_requests_target_website_id_fkey(id, name, domain, url))`;

const detailedLinkSelectFallback = `${linkSelectFallback}, publisher_site:websites!links_publisher_website_id_fkey(id, name, domain, url), request:exchange_requests!links_request_id_fkey(id, status, requester_id, recipient_id, placement_type, rel_value, target_page_url, published_url, requester_site:websites!exchange_requests_requester_website_id_fkey(id, name, domain, url), target_site:websites!exchange_requests_target_website_id_fkey(id, name, domain, url))`;

async function selectLinks(
  build: (
    select: string,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
  primary: string,
  fallback: string,
) {
  const first = await build(primary);
  if (!first.error) return first.data;
  if (!isMissingColumn(first.error.message, "direction")) {
    throw new Error(first.error.message);
  }
  const second = await build(fallback);
  if (second.error) throw new Error(second.error.message);
  return second.data;
}

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

async function loadPartyProfiles(ids: string[]) {
  const unique = [...new Set(ids.filter(Boolean))];
  const profiles = new Map<string, RequestParty>();
  if (unique.length === 0) return profiles;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("party_profiles", {
    p_ids: unique,
  });
  if (error || !data) return profiles;

  for (const row of data as RequestParty[]) {
    profiles.set(row.id, row);
  }
  return profiles;
}

type DetailedLinkRow = PublishedLink & {
  publisher_site: RequestWebsite | RequestWebsite[] | null;
  request:
    | (Omit<LinkRequestSummary, "requester_site" | "target_site" | "requester_profile" | "recipient_profile"> & {
        requester_site: RequestWebsite | RequestWebsite[] | null;
        target_site: RequestWebsite | RequestWebsite[] | null;
      })
    | Array<
        Omit<LinkRequestSummary, "requester_site" | "target_site" | "requester_profile" | "recipient_profile"> & {
          requester_site: RequestWebsite | RequestWebsite[] | null;
          target_site: RequestWebsite | RequestWebsite[] | null;
        }
      >
    | null;
};

async function hydrateLinks(rows: DetailedLinkRow[]): Promise<DetailedLink[]> {
  const requestRows = rows
    .map((row) => firstRelation(row.request))
    .filter((row): row is NonNullable<typeof row> => Boolean(row));
  const profiles = await loadPartyProfiles(
    requestRows.flatMap((row) => [row.requester_id, row.recipient_id]),
  );

  return rows.map((row) => {
    const request = firstRelation(row.request);
    return {
      id: row.id,
      request_id: row.request_id,
      publisher_website_id: row.publisher_website_id,
      page_url: row.page_url,
      target_url: row.target_url,
      anchor_text: row.anchor_text,
      agreed_rel: row.agreed_rel,
      last_rel: row.last_rel,
      is_live: row.is_live,
      last_checked_at: row.last_checked_at,
      created_at: row.created_at,
      direction: row.direction ?? "outbound",
      publisher_site: firstRelation(row.publisher_site),
      request: request
        ? {
            ...request,
            requester_site: firstRelation(request.requester_site),
            target_site: firstRelation(request.target_site),
            requester_profile: profiles.get(request.requester_id) ?? null,
            recipient_profile: profiles.get(request.recipient_id) ?? null,
          }
        : null,
    };
  });
}

export async function listOwnLinks() {
  await requireProfile();
  const supabase = await createClient();
  const data = await selectLinks(
    (select) =>
      supabase.from("links").select(select).order("created_at", { ascending: false }),
    linkSelect,
    linkSelectFallback,
  );

  return ((data ?? []) as PublishedLink[]).map((link) => ({
    ...link,
    direction: link.direction ?? "outbound",
  }));
}

export async function listOwnDetailedLinks() {
  await requireProfile();
  const supabase = await createClient();
  const data = await selectLinks(
    (select) =>
      supabase.from("links").select(select).order("created_at", { ascending: false }),
    detailedLinkSelect,
    detailedLinkSelectFallback,
  );

  return hydrateLinks((data ?? []) as DetailedLinkRow[]);
}

export async function getLinkForRequest(requestId: string) {
  const links = await getLinksForRequest(requestId);
  return links[0] ?? null;
}

export async function getLinksForRequest(requestId: string) {
  await requireProfile();
  const supabase = await createClient();
  const data = await selectLinks(
    (select) =>
      supabase
        .from("links")
        .select(select)
        .eq("request_id", requestId)
        .order("created_at", { ascending: true }),
    linkSelect,
    linkSelectFallback,
  );

  return ((data ?? []) as PublishedLink[]).map((link) => ({
    ...link,
    direction: link.direction ?? "outbound",
  }));
}

export async function getDetailedLink(id: string) {
  await requireProfile();
  const supabase = await createClient();
  const data = await selectLinks(
    (select) => supabase.from("links").select(select).eq("id", id).maybeSingle(),
    detailedLinkSelect,
    detailedLinkSelectFallback,
  );

  if (!data) return null;
  const [link] = await hydrateLinks([data as DetailedLinkRow]);
  return link ?? null;
}

export async function listLinkChecks(linkId: string) {
  await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("link_checks")
    .select("id, link_id, checked_at, http_status, found, rel_value, error")
    .eq("link_id", linkId)
    .order("checked_at", { ascending: false })
    .limit(20);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as LinkCheck[];
}
