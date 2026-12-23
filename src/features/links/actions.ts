"use server";

import { revalidatePath } from "next/cache";

import { checkPublishedLink } from "@/lib/links/check";
import { getCurrentProfile, requireProfile } from "@/lib/auth/dal";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { normalizeDomain, normalizeWebsiteUrl } from "@/lib/websites/domain";
import { notifyUser } from "@/features/notifications/notify";
import { syncRequestLinkStatus } from "@/features/links/status";

export type LinkActionResult = {
  error?: string;
  success?: string;
};

function pageOnDomain(input: string, domain: string) {
  const normalized = normalizeWebsiteUrl(input);
  if (normalized.domain !== normalizeDomain(domain)) {
    throw new Error("The published page must be on your listed website.");
  }
  return normalized.url;
}

async function recordCheck(input: {
  linkId: string;
  found: boolean;
  httpStatus: number | null;
  relValue: string | null;
  error: string | null;
}) {
  const supabase = await createClient();
  await supabase.from("link_checks").insert({
    link_id: input.linkId,
    http_status: input.httpStatus,
    found: input.found,
    rel_value: input.relValue,
    error: input.error,
  });
}

export async function publishLinkAction(input: {
  requestId: string;
  pageUrl: string;
  side?: "outbound" | "return";
}): Promise<LinkActionResult> {
  const { user } = await requireProfile();
  const limit = await checkRateLimit(`link-publish:${user.id}`, 12, 15 * 60 * 1000);
  if (!limit.allowed) {
    return { error: "Too many link checks. Try again later." };
  }

  const side = input.side === "return" ? "return" : "outbound";
  const supabase = await createClient();
  const { data: request, error } = await supabase
    .from("exchange_requests")
    .select(
      "id, requester_id, recipient_id, status, target_page_url, anchor_text, rel_value, placement_type, requester_website_id, target_website_id, return_page_url, return_anchor_text",
    )
    .eq("id", input.requestId)
    .maybeSingle();

  if (error || !request) {
    return { error: "Request not found." };
  }
  if (side === "outbound" && request.recipient_id !== user.id) {
    return { error: "Only the publisher can submit the published page." };
  }
  if (side === "return" && request.requester_id !== user.id) {
    return { error: "Only the requester can submit the return page." };
  }
  if (side === "return" && !request.return_page_url) {
    return { error: "This request does not include a return link." };
  }
  if (!["accepted", "published", "verified"].includes(request.status)) {
    return { error: "This request is not ready for a published link." };
  }
  if (side === "outbound" && request.placement_type === "guest_post") {
    const { data: article } = await supabase
      .from("articles")
      .select("status")
      .eq("request_id", request.id)
      .maybeSingle();
    if (!article || article.status !== "approved") {
      return {
        error: "The publisher must approve the article before this guest post can be submitted.",
      };
    }
  }

  const [{ data: requesterSite }, { data: targetSite }] = await Promise.all([
    supabase
      .from("websites")
      .select("id, url, domain")
      .eq("id", request.requester_website_id)
      .maybeSingle(),
    supabase
      .from("websites")
      .select("id, url, domain")
      .eq("id", request.target_website_id)
      .maybeSingle(),
  ]);

  if (!requesterSite || !targetSite) {
    return { error: "The websites for this request could not be loaded." };
  }

  const publisherSite = side === "return" ? requesterSite : targetSite;
  const linkedSite = side === "return" ? targetSite : requesterSite;
  const anchorText =
    side === "return"
      ? (request.return_anchor_text ?? request.anchor_text)
      : request.anchor_text;

  let pageUrl: string;
  try {
    pageUrl = pageOnDomain(input.pageUrl, publisherSite.domain);
  } catch (caught) {
    return {
      error:
        caught instanceof Error
          ? caught.message
          : "Enter a valid published page URL.",
    };
  }

  const check = await checkPublishedLink({
    pageUrl,
    targetDomain: linkedSite.domain,
    anchorText,
    agreedRel: request.rel_value,
  });

  const { data: existing } = await supabase
    .from("links")
    .select("id")
    .eq("request_id", request.id)
    .eq("publisher_website_id", publisherSite.id)
    .maybeSingle();

  const linkPayload = {
    request_id: request.id,
    publisher_website_id: publisherSite.id,
    page_url: pageUrl,
    target_url: linkedSite.url,
    anchor_text: anchorText,
    agreed_rel: request.rel_value,
    last_rel: check.relValue,
    is_live: check.found,
    last_checked_at: new Date().toISOString(),
    direction: side,
  };

  const linkWrite = existing
    ? await supabase.from("links").update(linkPayload).eq("id", existing.id).select("id").single()
    : await supabase.from("links").insert(linkPayload).select("id").single();

  if (linkWrite.error || !linkWrite.data) {
    if (linkWrite.error?.message && /direction|links_request_id_key/i.test(linkWrite.error.message)) {
      return {
        error: "Run the latest SQL migration before publishing both exchange links.",
      };
    }
    return { error: linkWrite.error?.message ?? "The link could not be saved." };
  }

  await recordCheck({
    linkId: linkWrite.data.id,
    found: check.found,
    httpStatus: check.httpStatus,
    relValue: check.relValue,
    error: check.error,
  });

  const { error: updateError } = await supabase
    .from("exchange_requests")
    .update(
      side === "return"
        ? { return_published_url: pageUrl }
        : { published_url: pageUrl },
    )
    .eq("id", request.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await syncRequestLinkStatus(request.id);

  const otherUserId =
    user.id === request.requester_id ? request.recipient_id : request.requester_id;
  await notifyUser({
    userId: otherUserId,
    type: check.found ? "link_verified" : "link_check_failed",
    title: check.found ? "Link verified" : "Link check failed",
    body: check.found
      ? "A published exchange link matches the agreed anchor text and rel value."
      : (check.error ?? "The published link could not be verified."),
    data: { requestId: request.id },
  });

  revalidatePath("/links");
  revalidatePath("/requests");
  revalidatePath(`/requests/${request.id}`);
  revalidatePath(`/chat/${request.id}`);
  revalidatePath("/notifications");

  if (!check.found) {
    return { error: check.error ?? "The published link could not be verified." };
  }

  return { success: "The published link is live and matches the agreement." };
}

export async function recheckLinkAction(linkId: string): Promise<LinkActionResult> {
  const { user } = await requireProfile();
  const limit = await checkRateLimit(`link-recheck:${user.id}`, 20, 15 * 60 * 1000);
  if (!limit.allowed) {
    return { error: "Too many link checks. Try again later." };
  }

  const supabase = await createClient();
  const primaryLink = await supabase
    .from("links")
    .select(
      "id, request_id, page_url, anchor_text, agreed_rel, publisher_website_id, direction",
    )
    .eq("id", linkId)
    .maybeSingle();
  const linkResult =
    primaryLink.error && /direction/i.test(primaryLink.error.message)
      ? await supabase
          .from("links")
          .select(
            "id, request_id, page_url, anchor_text, agreed_rel, publisher_website_id",
          )
          .eq("id", linkId)
          .maybeSingle()
      : primaryLink;
  const { data: link, error } = linkResult;

  if (error || !link) {
    return { error: "Link not found." };
  }

  const { data: request } = await supabase
    .from("exchange_requests")
    .select(
      "id, requester_id, recipient_id, requester_website_id, target_website_id, status",
    )
    .eq("id", link.request_id)
    .maybeSingle();

  const profile = await getCurrentProfile();
  const isAdmin = profile?.role === "admin";
  if (
    !request ||
    (!isAdmin &&
      request.requester_id !== user.id &&
      request.recipient_id !== user.id)
  ) {
    return { error: "You cannot check this link." };
  }

  const linkedWebsiteId =
    link.publisher_website_id === request.requester_website_id
      ? request.target_website_id
      : request.requester_website_id;
  const { data: linkedSite } = await supabase
    .from("websites")
    .select("domain")
    .eq("id", linkedWebsiteId)
    .maybeSingle();

  if (!linkedSite) {
    return { error: "The linked website could not be loaded." };
  }

  const check = await checkPublishedLink({
    pageUrl: link.page_url,
    targetDomain: linkedSite.domain,
    anchorText: link.anchor_text,
    agreedRel: link.agreed_rel,
  });

  const { error: updateError } = await supabase
    .from("links")
    .update({
      last_rel: check.relValue,
      is_live: check.found,
      last_checked_at: new Date().toISOString(),
    })
    .eq("id", link.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await recordCheck({
    linkId: link.id,
    found: check.found,
    httpStatus: check.httpStatus,
    relValue: check.relValue,
    error: check.error,
  });

  await syncRequestLinkStatus(request.id);

  if (isAdmin) {
    const { writeAuditLog } = await import("@/features/admin/audit");
    await writeAuditLog({
      action: "link.rechecked",
      entityType: "link",
      entityId: link.id,
      metadata: { found: check.found, requestId: request.id },
    });
    await Promise.all([
      notifyUser({
        userId: request.requester_id,
        type: check.found ? "link_verified" : "link_check_failed",
        title: check.found ? "Link still live" : "Link check failed",
        body: check.found
          ? "An editor rechecked the published link and it is still live."
          : (check.error ?? "An editor recheck could not verify the published link."),
        data: { requestId: request.id },
      }),
      notifyUser({
        userId: request.recipient_id,
        type: check.found ? "link_verified" : "link_check_failed",
        title: check.found ? "Link still live" : "Link check failed",
        body: check.found
          ? "An editor rechecked the published link and it is still live."
          : (check.error ?? "An editor recheck could not verify the published link."),
        data: { requestId: request.id },
      }),
    ]);
  } else {
    const otherUserId =
      user.id === request.requester_id ? request.recipient_id : request.requester_id;
    await notifyUser({
      userId: otherUserId,
      type: check.found ? "link_verified" : "link_check_failed",
      title: check.found ? "Link still live" : "Link check failed",
      body: check.found
        ? "A recheck confirmed the published link is still live."
        : (check.error ?? "A recheck could not verify the published link."),
      data: { requestId: request.id },
    });
  }

  revalidatePath("/links");
  revalidatePath(`/links/${link.id}`);
  revalidatePath(`/requests/${request.id}`);
  revalidatePath("/notifications");
  revalidatePath("/admin/links");

  if (!check.found) {
    return { error: check.error ?? "The link is not live." };
  }

  return { success: "The link is still live." };
}
