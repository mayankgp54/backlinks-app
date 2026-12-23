import "server-only";

import { requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export async function listReviewsForRequest(requestId: string) {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .select("id, request_id, reviewer_id, reviewee_id, rating, comment, created_at")
    .eq("request_id", requestId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);

  return {
    reviews: data ?? [],
    ownReview: (data ?? []).find((review) => review.reviewer_id === user.id) ?? null,
  };
}
