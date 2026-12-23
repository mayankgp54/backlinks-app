import "server-only";

import { notifyUser } from "@/features/notifications/notify";
import { createAdminClient } from "@/lib/supabase/admin";

export async function sendDeadlineReminders() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { reminded: 0 };
  }

  const admin = createAdminClient();
  const now = new Date();
  const soon = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const { data: deadlines } = await admin
    .from("collaboration_deadlines")
    .select("id, request_id, due_at, reminder_sent_at")
    .is("reminder_sent_at", null)
    .lte("due_at", soon.toISOString())
    .gte("due_at", now.toISOString());

  let reminded = 0;
  for (const deadline of deadlines ?? []) {
    const { data: request } = await admin
      .from("exchange_requests")
      .select("id, requester_id, recipient_id, anchor_text, status")
      .eq("id", deadline.request_id)
      .maybeSingle();
    if (!request || !["accepted", "published", "verified"].includes(request.status)) {
      continue;
    }

    await notifyUser({
      userId: request.requester_id,
      type: "deadline",
      title: "Deadline approaching",
      body: `“${request.anchor_text}” is due within 24 hours.`,
      data: { requestId: request.id },
    });
    await notifyUser({
      userId: request.recipient_id,
      type: "deadline",
      title: "Deadline approaching",
      body: `“${request.anchor_text}” is due within 24 hours.`,
      data: { requestId: request.id },
    });
    await admin
      .from("collaboration_deadlines")
      .update({ reminder_sent_at: now.toISOString() })
      .eq("id", deadline.id);
    reminded += 1;
  }

  return { reminded };
}
