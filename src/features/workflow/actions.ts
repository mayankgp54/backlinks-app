"use server";

import { revalidatePath } from "next/cache";

import { notifyUser } from "@/features/notifications/notify";
import { getRequest } from "@/features/requests/queries";
import { requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

function revalidateWorkflow(requestId: string) {
  revalidatePath("/requests");
  revalidatePath("/requests/board");
  revalidatePath(`/requests/${requestId}`);
  revalidatePath(`/requests/${requestId}/article`);
  revalidatePath("/notifications");
}

export async function saveArticleAction(input: {
  requestId: string;
  title: string;
  body: string;
  submitForReview?: boolean;
}) {
  const { user } = await requireProfile();
  const request = await getRequest(input.requestId);
  if (!request) return { error: "Request not found." };
  if (!["accepted", "published", "verified"].includes(request.status)) {
    return { error: "Articles can be edited after a request is accepted." };
  }

  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length < 2) return { error: "Enter a title." };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("articles")
    .select("id, status")
    .eq("request_id", request.id)
    .maybeSingle();

  const status = input.submitForReview ? "in_review" : "draft";
  let articleId = existing?.id as string | undefined;

  if (existing) {
    if (existing.status === "approved" || existing.status === "published") {
      return { error: "This article is already approved. Ask the editor to reopen it." };
    }
    const { error } = await supabase
      .from("articles")
      .update({ title, body, status, updated_by: user.id })
      .eq("id", existing.id);
    if (error) return { error: error.message };
  } else {
    const { data, error } = await supabase
      .from("articles")
      .insert({
        request_id: request.id,
        title,
        body,
        status,
        updated_by: user.id,
      })
      .select("id")
      .single();
    if (error || !data) return { error: error?.message ?? "Could not save the draft." };
    articleId = data.id;
  }

  if (articleId) {
    await supabase.from("article_revisions").insert({
      article_id: articleId,
      editor_id: user.id,
      title,
      body,
    });
  }

  if (input.submitForReview) {
    const editorId =
      request.recipient_id === user.id ? request.requester_id : request.recipient_id;
    await notifyUser({
      userId: editorId,
      type: "article_review",
      title: "Article ready for review",
      body: `${title} was submitted for editor approval.`,
      data: { requestId: request.id },
    });
  }

  revalidateWorkflow(request.id);
  return { success: input.submitForReview ? "Submitted for review." : "Draft saved." };
}

export async function reviewArticleAction(input: {
  requestId: string;
  decision: "approved" | "draft";
}) {
  const { user } = await requireProfile();
  const request = await getRequest(input.requestId);
  if (!request) return { error: "Request not found." };
  if (request.recipient_id !== user.id) {
    return { error: "Only the publisher can approve the article." };
  }

  const supabase = await createClient();
  const { data: article } = await supabase
    .from("articles")
    .select("id, title, status")
    .eq("request_id", request.id)
    .maybeSingle();
  if (!article) return { error: "No article draft yet." };

  const { error } = await supabase
    .from("articles")
    .update({
      status: input.decision === "approved" ? "approved" : "draft",
      approved_by: input.decision === "approved" ? user.id : null,
      approved_at: input.decision === "approved" ? new Date().toISOString() : null,
    })
    .eq("id", article.id);
  if (error) return { error: error.message };

  await notifyUser({
    userId: request.requester_id,
    type: "article_review",
    title: input.decision === "approved" ? "Article approved" : "Article returned",
    body:
      input.decision === "approved"
        ? `${article.title} was approved for publishing.`
        : `${article.title} was returned for more edits.`,
    data: { requestId: request.id },
  });

  revalidateWorkflow(request.id);
  return {
    success:
      input.decision === "approved"
        ? "Article approved."
        : "Article returned to draft.",
  };
}

export async function addArticleCommentAction(input: {
  requestId: string;
  body: string;
}) {
  const { user } = await requireProfile();
  const request = await getRequest(input.requestId);
  if (!request) return { error: "Request not found." };
  const body = input.body.trim();
  if (!body) return { error: "Enter a comment." };

  const supabase = await createClient();
  const { data: article } = await supabase
    .from("articles")
    .select("id")
    .eq("request_id", request.id)
    .maybeSingle();
  if (!article) return { error: "Save a draft before commenting." };

  const { error } = await supabase.from("article_comments").insert({
    article_id: article.id,
    author_id: user.id,
    body,
  });
  if (error) return { error: error.message };

  revalidateWorkflow(request.id);
  return { success: "Comment added." };
}

export async function saveDeadlineAction(input: {
  requestId: string;
  dueAt: string;
}) {
  const { user } = await requireProfile();
  const request = await getRequest(input.requestId);
  if (!request) return { error: "Request not found." };
  if (!["accepted", "published", "verified"].includes(request.status)) {
    return { error: "Deadlines apply to accepted collaborations." };
  }

  const due = new Date(input.dueAt);
  if (Number.isNaN(due.getTime())) return { error: "Enter a valid deadline." };

  const supabase = await createClient();
  const { error } = await supabase.from("collaboration_deadlines").upsert(
    {
      request_id: request.id,
      due_at: due.toISOString(),
      created_by: user.id,
      reminder_sent_at: null,
    },
    { onConflict: "request_id" },
  );
  if (error) return { error: error.message };

  const partnerId =
    request.requester_id === user.id ? request.recipient_id : request.requester_id;
  await notifyUser({
    userId: partnerId,
    type: "deadline",
    title: "Collaboration deadline set",
    body: `A deadline was set for “${request.anchor_text}”.`,
    data: { requestId: request.id },
  });

  revalidateWorkflow(request.id);
  return { success: "Deadline saved." };
}
