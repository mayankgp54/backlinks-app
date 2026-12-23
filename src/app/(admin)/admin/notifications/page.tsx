import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { Card } from "@/components/ui/card";
import { AnnouncementForm } from "@/features/admin/components/announcement-form";
import { listAnnouncements } from "@/features/admin/queries";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Admin notifications",
};

async function NotificationsContent() {
  const announcements = await listAnnouncements();

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Send an announcement to every active member. It appears in their notification inbox."
      />
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <h2 className="mb-4 text-lg font-semibold">New announcement</h2>
          <AnnouncementForm />
        </Card>
        <div className="space-y-4">
          {announcements.length === 0 ? (
            <EmptyState
              title="No announcements yet"
              description="Sent announcements will be listed here."
            />
          ) : (
            announcements.map((item) => (
              <Card key={item.id}>
                <p className="font-semibold">{item.title}</p>
                <p className="mt-2 text-sm leading-6">{item.body}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {formatUtc(item.created_at)}
                </p>
              </Card>
            ))
          )}
        </div>
      </div>
    </>
  );
}

export default function AdminNotificationsPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading notifications" />}>
      <NotificationsContent />
    </Suspense>
  );
}
