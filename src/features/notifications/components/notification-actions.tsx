"use client";

import { useRouter } from "next/navigation";

import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/features/notifications/actions";
import { Button } from "@/components/ui/button";

export function MarkReadButton({ notificationId }: { notificationId: string }) {
  const router = useRouter();

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={async () => {
        await markNotificationReadAction(notificationId);
        router.refresh();
      }}
    >
      Mark read
    </Button>
  );
}

export function MarkAllReadButton() {
  const router = useRouter();

  return (
    <Button
      type="button"
      variant="secondary"
      onClick={async () => {
        await markAllNotificationsReadAction();
        router.refresh();
      }}
    >
      Mark all read
    </Button>
  );
}
