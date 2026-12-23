import "server-only";

import { checkPublishedLink } from "@/lib/links/check";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyUser } from "@/features/notifications/notify";

const BATCH_SIZE = 40;

type ScheduledLink = {
  id: string;
  request_id: string;
  page_url: string;
  anchor_text: string;
  agreed_rel: "sponsored" | "nofollow";
  is_live: boolean;
  publisher_website_id: string;
  exchange_requests:
    | {
        id: string;
        requester_id: string;
        recipient_id: string;
        requester_website_id: string;
        target_website_id: string;
        return_page_url: string | null;
        status: string;
      }
    | Array<{
        id: string;
        requester_id: string;
        recipient_id: string;
        requester_website_id: string;
        target_website_id: string;
        return_page_url: string | null;
        status: string;
      }>;
};

function firstRequest(value: ScheduledLink["exchange_requests"]) {
  return Array.isArray(value) ? value[0] ?? null : value;
}

export async function runScheduledLinkChecks() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Scheduled checks need SUPABASE_SERVICE_ROLE_KEY.");
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("links")
    .select(
      "id, request_id, page_url, anchor_text, agreed_rel, is_live, publisher_website_id, exchange_requests!inner(id, requester_id, recipient_id, requester_website_id, target_website_id, return_page_url, status)",
    )
    .in("exchange_requests.status", ["published", "verified", "completed"])
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .limit(BATCH_SIZE);

  if (error) {
    throw new Error(error.message);
  }

  let checked = 0;
  let disappeared = 0;

  for (const row of (data ?? []) as ScheduledLink[]) {
    const request = firstRequest(row.exchange_requests);
    if (!request) continue;

    const linkedWebsiteId =
      row.publisher_website_id === request.requester_website_id
        ? request.target_website_id
        : request.requester_website_id;
    const { data: linkedSite } = await admin
      .from("websites")
      .select("domain")
      .eq("id", linkedWebsiteId)
      .maybeSingle();

    if (!linkedSite) continue;

    const check = await checkPublishedLink({
      pageUrl: row.page_url,
      targetDomain: linkedSite.domain,
      anchorText: row.anchor_text,
      agreedRel: row.agreed_rel,
    });

    await admin
      .from("links")
      .update({
        last_rel: check.relValue,
        is_live: check.found,
        last_checked_at: new Date().toISOString(),
      })
      .eq("id", row.id);

    await admin.from("link_checks").insert({
      link_id: row.id,
      http_status: check.httpStatus,
      found: check.found,
      rel_value: check.relValue,
      error: check.error,
    });

    if (request.status === "published" || request.status === "verified") {
      const { data: requestLinks } = await admin
        .from("links")
        .select("publisher_website_id, is_live")
        .eq("request_id", request.id);
      const outboundLive = (requestLinks ?? []).some(
        (link) =>
          link.publisher_website_id === request.target_website_id && link.is_live,
      );
      const returnLive =
        !request.return_page_url ||
        (requestLinks ?? []).some(
          (link) =>
            link.publisher_website_id === request.requester_website_id &&
            link.is_live,
        );
      await admin
        .from("exchange_requests")
        .update({ status: outboundLive && returnLive ? "verified" : "published" })
        .eq("id", request.id);
    }

    if (row.is_live && !check.found) {
      disappeared += 1;
      const body =
        check.error ??
        "A scheduled check could not find the published link on the agreed page.";
      await Promise.all([
        notifyUser({
          userId: request.requester_id,
          type: "link_missing",
          title: "Published link missing",
          body,
          data: { requestId: request.id },
        }),
        notifyUser({
          userId: request.recipient_id,
          type: "link_missing",
          title: "Published link missing",
          body,
          data: { requestId: request.id },
        }),
      ]);
    }

    checked += 1;
  }

  return { checked, disappeared };
}
