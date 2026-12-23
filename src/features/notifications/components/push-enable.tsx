"use client";

import { useEffect, useState } from "react";

import {
  removePushSubscriptionAction,
  savePushSubscriptionAction,
} from "@/features/notifications/push-actions";
import { Button } from "@/components/ui/button";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
}

export function PushEnable({
  publicKey,
}: {
  publicKey?: string;
}) {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!publicKey || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      return;
    }

    let cancelled = false;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((registration) => registration.pushManager.getSubscription())
      .then((subscription) => {
        if (cancelled) return;
        setSupported(true);
        setEnabled(Boolean(subscription));
      })
      .catch(() => {
        if (!cancelled) setSupported(false);
      });

    return () => {
      cancelled = true;
    };
  }, [publicKey]);

  if (!publicKey || !supported) {
    return null;
  }

  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium">Browser push notifications</p>
          <p className="text-sm text-muted-foreground">
            Get an alert when a request, message, or link check needs your attention.
          </p>
        </div>
        <Button
          type="button"
          variant={enabled ? "secondary" : "primary"}
          disabled={pending}
          onClick={async () => {
            setPending(true);
            setMessage(null);
            try {
              const registration = await navigator.serviceWorker.ready;
              if (enabled) {
                const subscription = await registration.pushManager.getSubscription();
                await subscription?.unsubscribe();
                await removePushSubscriptionAction(subscription?.endpoint);
                setEnabled(false);
                setMessage("Browser notifications are off.");
              } else {
                const permission = await Notification.requestPermission();
                if (permission !== "granted") {
                  setMessage("Allow notifications in the browser to turn this on.");
                  setPending(false);
                  return;
                }
                const subscription = await registration.pushManager.subscribe({
                  userVisibleOnly: true,
                  applicationServerKey: urlBase64ToUint8Array(publicKey),
                });
                const json = subscription.toJSON();
                const result = await savePushSubscriptionAction({
                  endpoint: json.endpoint ?? "",
                  p256dh: json.keys?.p256dh ?? "",
                  auth: json.keys?.auth ?? "",
                });
                if (result.error) {
                  setMessage(result.error);
                } else {
                  setEnabled(true);
                  setMessage(result.success ?? "Browser notifications are on.");
                }
              }
            } catch {
              setMessage("This browser could not enable push notifications.");
            }
            setPending(false);
          }}
        >
          {enabled ? "Turn off" : "Turn on"}
        </Button>
      </div>
      {message ? <p className="mt-2 text-sm text-muted-foreground">{message}</p> : null}
    </div>
  );
}
