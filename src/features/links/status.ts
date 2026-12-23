import "server-only";

import { isMissingColumn } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";

export async function syncRequestLinkStatus(requestId: string) {
  const supabase = await createClient();
  const primary = await supabase
    .from("exchange_requests")
    .select(
      "id, status, requester_website_id, target_website_id, return_page_url",
    )
    .eq("id", requestId)
    .maybeSingle();

  const loaded =
    primary.error && isMissingColumn(primary.error.message, "return_page_url")
      ? await supabase
          .from("exchange_requests")
          .select("id, status, requester_website_id, target_website_id")
          .eq("id", requestId)
          .maybeSingle()
      : primary;

  const request = loaded.data
    ? {
        ...loaded.data,
        return_page_url:
          "return_page_url" in loaded.data
            ? (loaded.data.return_page_url as string | null)
            : null,
      }
    : null;

  if (loaded.error || !request) {
    return null;
  }
  if (!["accepted", "published", "verified"].includes(request.status)) {
    return request.status;
  }

  const { data: links } = await supabase
    .from("links")
    .select("publisher_website_id, is_live")
    .eq("request_id", requestId);

  const outbound = (links ?? []).find(
    (link) => link.publisher_website_id === request.target_website_id,
  );
  const returning = (links ?? []).find(
    (link) => link.publisher_website_id === request.requester_website_id,
  );
  const needsReturn = Boolean(request.return_page_url);
  const outboundLive = Boolean(outbound?.is_live);
  const returnLive = !needsReturn || Boolean(returning?.is_live);
  const hasAnyLink = Boolean(outbound || returning);

  let nextStatus = request.status;
  if (outboundLive && returnLive) {
    nextStatus = "verified";
  } else if (hasAnyLink) {
    nextStatus = "published";
  }

  if (nextStatus !== request.status) {
    await supabase
      .from("exchange_requests")
      .update({ status: nextStatus })
      .eq("id", requestId);
  }

  return nextStatus;
}
