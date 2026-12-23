import "server-only";

import { sendAppEmail } from "@/lib/email/send";
import { sendPushToUser } from "@/lib/push/send";
import { createAdminClient } from "@/lib/supabase/admin";

export async function notifyUser(input: {
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return;
  }

  const admin = createAdminClient();
  await admin.from("notifications").insert({
    user_id: input.userId,
    type: input.type,
    title: input.title,
    body: input.body,
    data: input.data ?? {},
  });

  const { data: profile } = await admin
    .from("profiles")
    .select("email, email_notifications, status")
    .eq("id", input.userId)
    .maybeSingle();

  if (!profile || profile.status !== "active") {
    return;
  }

  const href =
    input.type === "request_message" && input.data?.requestId
      ? `/chat/${input.data.requestId}`
      : input.data?.requestId
        ? `/requests/${input.data.requestId}`
        : "/notifications";

  if (profile.email && profile.email_notifications) {
    try {
      await sendAppEmail({
        to: profile.email,
        subject: input.title,
        body: input.body,
        href,
      });
    } catch {
      // In-app notification is already stored if email delivery fails.
    }
  }

  try {
    await sendPushToUser({
      userId: input.userId,
      title: input.title,
      body: input.body,
      href,
    });
  } catch {
    // In-app notification is already stored if push delivery fails.
  }
}
