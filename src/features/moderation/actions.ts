"use server";

import { revalidatePath } from "next/cache";

import { requireProfile } from "@/lib/auth/dal";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { notifyUser } from "@/features/notifications/notify";
import { maybeFlagReportedUser } from "@/features/trust/actions";
import {
  completeRequestSchema,
  disputeSchema,
  reportSchema,
  reviewSchema,
} from "@/features/moderation/validators";

export type ModerationActionResult = {
  error?: string;
  success?: string;
};

export async function createReportAction(
  input: unknown,
): Promise<ModerationActionResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the report." };
  }

  const { user } = await requireProfile();
  const limit = await checkRateLimit(`report:${user.id}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) {
    return { error: "Too many reports. Try again later." };
  }

  const supabase = await createClient();
  let reportedUserId = parsed.data.reportedUserId || null;
  const reportedWebsiteId = parsed.data.reportedWebsiteId || null;

  if (reportedWebsiteId) {
    const { data: website } = await supabase
      .from("websites")
      .select("id, owner_id, status")
      .eq("id", reportedWebsiteId)
      .maybeSingle();
    if (!website) {
      return { error: "That website could not be reported." };
    }
    if (website.owner_id === user.id) {
      return { error: "You cannot report your own website." };
    }
    reportedUserId = website.owner_id;
  }

  if (reportedUserId === user.id) {
    return { error: "You cannot report yourself." };
  }

  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    reported_user_id: reportedUserId,
    reported_website_id: reportedWebsiteId,
    reason: parsed.data.reason,
    description: parsed.data.description || null,
  });

  if (error) {
    return { error: error.message };
  }

  if (reportedUserId) {
    await maybeFlagReportedUser(reportedUserId);
  }

  revalidatePath("/admin/reports");
  revalidatePath("/admin/flags");
  return { success: "Report submitted. An editor will review it." };
}

export async function openDisputeAction(
  input: unknown,
): Promise<ModerationActionResult> {
  const parsed = disputeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Explain the dispute." };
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
  if (request.requester_id !== user.id && request.recipient_id !== user.id) {
    return { error: "You cannot dispute this request." };
  }
  if (!["accepted", "published", "verified"].includes(request.status)) {
    return { error: "This request cannot be disputed." };
  }

  const { error: updateError } = await supabase
    .from("exchange_requests")
    .update({
      status: "disputed",
      dispute_reason: parsed.data.reason,
      dispute_opened_by: user.id,
    })
    .eq("id", request.id);

  if (updateError) {
    return { error: updateError.message };
  }

  const otherUserId =
    user.id === request.requester_id ? request.recipient_id : request.requester_id;
  await notifyUser({
    userId: otherUserId,
    type: "request_disputed",
    title: "Request disputed",
    body: "The other party opened a dispute on this placement request.",
    data: { requestId: request.id },
  });

  revalidatePath("/requests");
  revalidatePath(`/requests/${request.id}`);
  revalidatePath("/admin/disputes");
  revalidatePath("/notifications");
  return { success: "Dispute opened. An editor will review it." };
}

export async function completeRequestAction(
  input: unknown,
): Promise<ModerationActionResult> {
  const parsed = completeRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Choose a valid request." };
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
  if (request.requester_id !== user.id && request.recipient_id !== user.id) {
    return { error: "You cannot complete this request." };
  }
  if (request.status !== "verified") {
    return {
      error:
        "A request can be completed after both exchange links are verified.",
    };
  }

  const { data: links } = await supabase
    .from("links")
    .select("id, is_live, publisher_website_id")
    .eq("request_id", request.id);
  const { data: fullRequest } = await supabase
    .from("exchange_requests")
    .select("requester_website_id, target_website_id, return_page_url")
    .eq("id", request.id)
    .maybeSingle();
  const outboundLive = (links ?? []).some(
    (link) =>
      link.publisher_website_id === fullRequest?.target_website_id && link.is_live,
  );
  const returnLive =
    !fullRequest?.return_page_url ||
    (links ?? []).some(
      (link) =>
        link.publisher_website_id === fullRequest.requester_website_id &&
        link.is_live,
    );
  if (!outboundLive || !returnLive) {
    return {
      error: "Both websites must have a verified live link before completion.",
    };
  }

  const { error: updateError } = await supabase
    .from("exchange_requests")
    .update({ status: "completed" })
    .eq("id", request.id);

  if (updateError) {
    return { error: updateError.message };
  }

  const otherUserId =
    user.id === request.requester_id ? request.recipient_id : request.requester_id;
  await notifyUser({
    userId: otherUserId,
    type: "request_completed",
    title: "Request completed",
    body: "The placement request was marked completed. You can leave a review.",
    data: { requestId: request.id },
  });

  revalidatePath("/requests");
  revalidatePath(`/requests/${request.id}`);
  revalidatePath("/notifications");
  return { success: "Request completed. You can leave a review." };
}

export async function createReviewAction(
  input: unknown,
): Promise<ModerationActionResult> {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the review." };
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
  if (request.status !== "completed") {
    return { error: "Reviews are available after a request is completed." };
  }
  if (request.requester_id !== user.id && request.recipient_id !== user.id) {
    return { error: "You cannot review this request." };
  }

  const revieweeId =
    user.id === request.requester_id ? request.recipient_id : request.requester_id;

  const { error: insertError } = await supabase.from("reviews").insert({
    request_id: request.id,
    reviewer_id: user.id,
    reviewee_id: revieweeId,
    rating: parsed.data.rating,
    comment: parsed.data.comment || null,
  });

  if (insertError) {
    if (insertError.code === "23505") {
      return { error: "You already reviewed this request." };
    }
    return { error: insertError.message };
  }

  await notifyUser({
    userId: revieweeId,
    type: "review_received",
    title: "New review",
    body: "The other party left a review on a completed request.",
    data: { requestId: request.id },
  });

  revalidatePath(`/requests/${request.id}`);
  revalidatePath("/notifications");
  return { success: "Review saved." };
}
