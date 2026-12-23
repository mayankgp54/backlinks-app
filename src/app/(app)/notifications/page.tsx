import type { Metadata } from "next";
import Link from "next/link";
import { Bell } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Card } from "@/components/ui/card";
import {
  MarkAllReadButton,
  MarkReadButton,
} from "@/features/notifications/components/notification-actions";
import { PushEnable } from "@/features/notifications/components/push-enable";
import { listNotifications } from "@/features/notifications/queries";

export const metadata: Metadata = {
  title: "Notifications",
};

export default async function NotificationsPage() {
  const notifications = await listNotifications();
  const unread = notifications.filter((item) => !item.read_at).length;

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <PageHeader
          title="Notifications"
          description="Request updates, link checks, and account alerts."
        />
        {unread > 0 ? <MarkAllReadButton /> : null}
      </div>
      <div className="mb-6">
        <PushEnable publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY} />
      </div>
      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" aria-hidden="true" />}
          title="No notifications yet"
          description="Request updates, messages, and link checks will appear here."
        />
      ) : (
        <div className="grid gap-4">
          {notifications.map((notification) => {
            const requestId = notification.data?.requestId;
            const websiteId = notification.data?.websiteId;
            const href =
              requestId && notification.type === "request_message"
                ? `/chat/${requestId}`
                : requestId
                  ? `/requests/${requestId}`
                  : websiteId
                    ? `/marketplace/${websiteId}`
                    : notification.type === "match_alert"
                      ? "/marketplace/alerts"
                      : null;
            return (
              <Card key={notification.id}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="font-semibold text-foreground">
                      {notification.title}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {notification.body}
                    </p>
                    {href ? (
                      <Link
                        href={href}
                        className="mt-2 inline-block text-sm font-medium text-primary"
                      >
                        {notification.type === "request_message"
                          ? "Open chat"
                          : websiteId || notification.type === "match_alert"
                            ? "Open listing"
                            : "Open request"}
                      </Link>
                    ) : null}
                  </div>
                  {!notification.read_at ? (
                    <MarkReadButton notificationId={notification.id} />
                  ) : (
                    <p className="text-xs text-muted-foreground">Read</p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
