"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireProfile } from "@/lib/auth/dal";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { normalizeDomain, normalizeWebsiteUrl } from "@/lib/websites/domain";
import { notifyUser } from "@/features/notifications/notify";
import {
  createRequestSchema,
  requestDecisionSchema,
  sendMessageSchema,
} from "@/features/requests/validators";

export type RequestActionResult = {
  error?: string;
  message?: {
    id: string;
    request_id: string;
    sender_id: string;
    body: string;
    read_at: string | null;
    created_at: string;
  };
};

function pageOnDomain(input: string, domain: string) {
  const normalized = normalizeWebsiteUrl(input);
  if (normalized.domain !== normalizeDomain(domain)) {
    throw new Error("The target page must be on the listed website.");
  }
  return normalized.url;
}

export async function createRequestAction(
  input: unknown,
): Promise<RequestActionResult> {
  const parsed = createRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  const { user } = await requireProfile();
  const limit = await checkRateLimit(`request-create:${user.id}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) {
    return { error: "Too many requests sent. Try again later." };
  }

  const supabase = await createClient();
  const [{ data: ownSite }, { data: targetSite }] = await Promise.all([
    supabase
      .from("websites")
      .select("id, owner_id, domain, status")
      .eq("id", parsed.data.requesterWebsiteId)
      .eq("owner_id", user.id)
      .maybeSingle(),
    supabase
      .from("websites")
      .select("id, owner_id, domain, status, accepts_guest_posts, accepts_link_inserts")
      .eq("id", parsed.data.targetWebsiteId)
      .maybeSingle(),
  ]);

  if (!ownSite || ownSite.status !== "approved") {
    return { error: "Choose one of your approved websites." };
  }
  if (!targetSite || targetSite.status !== "approved") {
    return { error: "That website is not available for requests." };
  }
  if (targetSite.owner_id === user.id) {
    return { error: "You cannot send a request to your own website." };
  }
  if (ownSite.id === targetSite.id) {
    return { error: "Choose two different websites." };
  }
  if (
    parsed.data.placementType === "guest_post" &&
    !targetSite.accepts_guest_posts
  ) {
    return { error: "This website is not accepting guest posts." };
  }
  if (
    parsed.data.placementType === "link_insert" &&
    !targetSite.accepts_link_inserts
  ) {
    return { error: "This website is not accepting link inserts." };
  }

  let targetPageUrl: string;
  let returnPageUrl: string;
  try {
    targetPageUrl = pageOnDomain(parsed.data.targetPageUrl, targetSite.domain);
    returnPageUrl = pageOnDomain(parsed.data.returnPageUrl, ownSite.domain);
  } catch (caught) {
    return {
      error:
        caught instanceof Error
          ? caught.message
          : "Enter a valid page URL.",
    };
  }

  const { data: existing } = await supabase
    .from("exchange_requests")
    .select("id")
    .eq("requester_website_id", ownSite.id)
    .eq("target_website_id", targetSite.id)
    .in("status", ["pending", "accepted"])
    .limit(1)
    .maybeSingle();

  if (existing) {
    return {
      error: "An open request already exists between these two websites.",
    };
  }

  const { data, error } = await supabase
    .from("exchange_requests")
    .insert({
      requester_id: user.id,
      recipient_id: targetSite.owner_id,
      requester_website_id: ownSite.id,
      target_website_id: targetSite.id,
      target_page_url: targetPageUrl,
      anchor_text: parsed.data.anchorText,
      message: parsed.data.message || null,
      rel_value: parsed.data.relValue,
      placement_type: parsed.data.placementType,
      return_page_url: returnPageUrl,
      return_anchor_text: parsed.data.returnAnchorText,
      status: "pending",
    })
    .select("id")
    .single();

  if (error || !data) {
    if (error?.message && /return_page_url|return_anchor_text/i.test(error.message)) {
      return {
        error:
          "Run the latest SQL migration before sending exchange requests.",
      };
    }
    return { error: error?.message ?? "The request could not be sent." };
  }

  await notifyUser({
    userId: targetSite.owner_id,
    type: "request_received",
    title: "New link exchange request",
    body: `A request was sent for anchor text "${parsed.data.anchorText}". Open it to accept or reject.`,
    data: { requestId: data.id },
  });

  revalidatePath("/requests");
  revalidatePath("/chat");
  revalidatePath("/notifications");
  redirect(`/requests/${data.id}`);
}

export async function decideRequestAction(
  input: unknown,
): Promise<RequestActionResult> {
  const parsed = requestDecisionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Choose a valid request action." };
  }

  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data: request, error } = await supabase
    .from("exchange_requests")
    .select("id, requester_id, recipient_id, status")
    .eq("id", parsed.data.requestId)
    .maybeSingle();

  if (error || !request) {
    return { error: "Request not found." };
  }

  if (parsed.data.decision === "cancelled") {
    if (request.requester_id !== user.id) {
      return { error: "Only the sender can cancel this request." };
    }
    if (request.status !== "pending" && request.status !== "accepted") {
      return { error: "This request can no longer be cancelled." };
    }
  } else {
    if (request.recipient_id !== user.id) {
      return { error: "Only the recipient can accept or reject this request." };
    }
    if (request.status !== "pending") {
      return { error: "This request is no longer pending." };
    }
  }

  const { error: updateError } = await supabase
    .from("exchange_requests")
    .update({ status: parsed.data.decision })
    .eq("id", request.id);

  if (updateError) {
    return { error: updateError.message };
  }

  const recipientId =
    parsed.data.decision === "cancelled"
      ? request.recipient_id
      : request.requester_id;
  const titles = {
    accepted: "Request accepted",
    rejected: "Request rejected",
    cancelled: "Request cancelled",
  } as const;

  await notifyUser({
    userId: recipientId,
    type: `request_${parsed.data.decision}`,
    title: titles[parsed.data.decision],
    body: `The link exchange request was ${parsed.data.decision}.`,
    data: { requestId: request.id },
  });

  revalidatePath("/requests");
  revalidatePath(`/requests/${request.id}`);
  revalidatePath("/chat");
  revalidatePath("/notifications");
  return {};
}

export async function sendMessageAction(
  input: unknown,
): Promise<RequestActionResult> {
  const parsed = sendMessageSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a message." };
  }

  const { user } = await requireProfile();
  const limit = await checkRateLimit(`request-message:${user.id}`, 30, 10 * 60 * 1000);
  if (!limit.allowed) {
    return { error: "Too many messages. Try again later." };
  }

  const supabase = await createClient();
  const { data: request, error } = await supabase
    .from("exchange_requests")
    .select("id, requester_id, recipient_id, status")
    .eq("id", parsed.data.requestId)
    .maybeSingle();

  if (error || !request) {
    return { error: "Request not found." };
  }
  if (request.requester_id !== user.id && request.recipient_id !== user.id) {
    return { error: "You cannot message on this request." };
  }
  if (
    !["pending", "accepted", "published", "verified", "disputed"].includes(
      request.status,
    )
  ) {
    return { error: "This request is closed." };
  }

  const { data, error: insertError } = await supabase
    .from("messages")
    .insert({
      request_id: request.id,
      sender_id: user.id,
      body: parsed.data.body,
    })
    .select("id, request_id, sender_id, body, read_at, created_at")
    .single();

  if (insertError || !data) {
    return { error: insertError?.message ?? "The message could not be sent." };
  }

  const otherUserId =
    user.id === request.requester_id ? request.recipient_id : request.requester_id;
  await notifyUser({
    userId: otherUserId,
    type: "request_message",
    title: "New request message",
    body: "You have a new message on a link exchange request.",
    data: { requestId: request.id },
  });

  revalidatePath(`/requests/${request.id}`);
  revalidatePath("/chat");
  revalidatePath(`/chat/${request.id}`);
  revalidatePath("/notifications");
  return { message: data };
}
