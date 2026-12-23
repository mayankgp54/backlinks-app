"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/features/admin/audit";
import { notifyUser } from "@/features/notifications/notify";
import { requireAdmin } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function createTrustFlagAction(input: {
  userId?: string;
  websiteId?: string;
  kind: "spam" | "link_farm" | "quality" | "other";
  reason: string;
}) {
  const reason = input.reason.trim();
  if (reason.length < 5) return { error: "Enter a reason of at least 5 characters." };
  if (!input.userId && !input.websiteId) {
    return { error: "Choose a user or website to flag." };
  }

  const supabase = await createClient();
  const { user } = await requireAdmin();
  const { error } = await supabase.from("trust_flags").insert({
    user_id: input.userId ?? null,
    website_id: input.websiteId ?? null,
    kind: input.kind,
    reason,
    status: "open",
    created_by: user.id,
  });
  if (error) return { error: error.message };

  await writeAuditLog({
    action: "trust.flag_created",
    entityType: input.websiteId ? "website" : "profile",
    entityId: input.websiteId ?? input.userId ?? null,
    metadata: { kind: input.kind },
  });

  revalidatePath("/admin/flags");
  return { success: "Flag sent to the quality queue. No account was banned." };
}

export async function reviewTrustFlagAction(input: {
  id: string;
  status: "under_review" | "cleared" | "upheld";
  reviewNote?: string;
}) {
  const { user } = await requireAdmin();
  const supabase = await createClient();
  const { data: flag } = await supabase
    .from("trust_flags")
    .select("id, user_id, status")
    .eq("id", input.id)
    .maybeSingle();
  if (!flag) return { error: "Flag not found." };

  const { error } = await supabase
    .from("trust_flags")
    .update({
      status: input.status,
      reviewed_by: user.id,
      review_note: input.reviewNote?.trim() || null,
    })
    .eq("id", flag.id);
  if (error) return { error: error.message };

  await writeAuditLog({
    action: "trust.flag_reviewed",
    entityType: "trust_flag",
    entityId: flag.id,
    metadata: { status: input.status },
  });

  if (flag.user_id) {
    await notifyUser({
      userId: flag.user_id,
      type: "trust_flag",
      title: "Quality review updated",
      body: `A quality flag on your account was marked ${input.status.replace("_", " ")}.`,
    });
  }

  revalidatePath("/admin/flags");
  return { success: "Flag updated. Account status was not changed automatically." };
}

export async function maybeFlagReportedUser(userId: string) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  const admin = createAdminClient();
  const { count } = await admin
    .from("reports")
    .select("id", { count: "exact", head: true })
    .eq("reported_user_id", userId)
    .in("status", ["open", "under_review"]);
  if ((count ?? 0) < 3) return;

  const { data: existing } = await admin
    .from("trust_flags")
    .select("id")
    .eq("user_id", userId)
    .eq("kind", "spam")
    .in("status", ["open", "under_review"])
    .limit(1)
    .maybeSingle();
  if (existing) return;

  await admin.from("trust_flags").insert({
    user_id: userId,
    kind: "spam",
    reason: "Three or more open reports need editor review.",
    status: "open",
  });
}
