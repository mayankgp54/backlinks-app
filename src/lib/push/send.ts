import "server-only";

import * as webpush from "web-push";

import { createAdminClient } from "@/lib/supabase/admin";

function vapidConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY,
  );
}

export async function sendPushToUser(input: {
  userId: string;
  title: string;
  body: string;
  href: string;
}) {
  if (!vapidConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return;
  }

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT ?? "mailto:noreply@zintool.com",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );

  const admin = createAdminClient();
  const profileQuery = await admin
    .from("profiles")
    .select("push_notifications, status")
    .eq("id", input.userId)
    .maybeSingle();
  const profile = profileQuery.error
    ? (
        await admin
          .from("profiles")
          .select("status")
          .eq("id", input.userId)
          .maybeSingle()
      ).data
    : profileQuery.data;

  if (
    !profile ||
    profile.status !== "active" ||
    ("push_notifications" in profile && profile.push_notifications === false)
  ) {
    return;
  }

  const { data: subscriptions } = await admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("user_id", input.userId);

  await Promise.all(
    (subscriptions ?? []).map(async (subscription) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: {
              p256dh: subscription.p256dh,
              auth: subscription.auth,
            },
          },
          JSON.stringify({
            title: input.title,
            body: input.body,
            href: input.href,
          }),
        );
      } catch (caught) {
        const statusCode =
          caught && typeof caught === "object" && "statusCode" in caught
            ? Number(caught.statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          await admin.from("push_subscriptions").delete().eq("id", subscription.id);
        }
      }
    }),
  );
}
