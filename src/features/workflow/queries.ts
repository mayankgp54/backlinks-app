import "server-only";

import { requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { getRequest } from "@/features/requests/queries";

export async function getArticleForRequest(requestId: string) {
  await requireProfile();
  const request = await getRequest(requestId);
  if (!request) return null;

  const supabase = await createClient();
  const { data: article } = await supabase
    .from("articles")
    .select(
      "id, request_id, title, body, status, updated_by, approved_by, approved_at, created_at, updated_at",
    )
    .eq("request_id", requestId)
    .maybeSingle();

  if (!article) {
    return { request, article: null, revisions: [], comments: [] };
  }

  const [{ data: revisions }, { data: comments }] = await Promise.all([
    supabase
      .from("article_revisions")
      .select("id, editor_id, title, body, created_at")
      .eq("article_id", article.id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("article_comments")
      .select("id, author_id, body, created_at")
      .eq("article_id", article.id)
      .order("created_at", { ascending: true }),
  ]);

  return {
    request,
    article,
    revisions: revisions ?? [],
    comments: comments ?? [],
  };
}

export async function getDeadlineForRequest(requestId: string) {
  await requireProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("collaboration_deadlines")
    .select("id, request_id, due_at, reminder_sent_at, created_at")
    .eq("request_id", requestId)
    .maybeSingle();
  return data;
}

export async function listOwnDeadlines() {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data: requests } = await supabase
    .from("exchange_requests")
    .select("id, anchor_text, status, requester_id, recipient_id")
    .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`)
    .in("status", ["accepted", "published", "verified"]);

  const ids = (requests ?? []).map((row) => row.id);
  if (ids.length === 0) return [];

  const { data: deadlines } = await supabase
    .from("collaboration_deadlines")
    .select("id, request_id, due_at")
    .in("request_id", ids)
    .order("due_at", { ascending: true });

  const requestMap = new Map((requests ?? []).map((row) => [row.id, row]));
  return (deadlines ?? []).map((deadline) => ({
    ...deadline,
    request: requestMap.get(deadline.request_id) ?? null,
  }));
}
