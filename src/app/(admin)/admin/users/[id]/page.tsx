import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { UserActions } from "@/features/admin/components/user-actions";
import { getAdminUser } from "@/features/admin/queries";
import { requireAdmin } from "@/lib/auth/dal";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "User detail",
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function AdminUserDetailContent({
  params,
}: {
  params: PageProps<"/admin/users/[id]">["params"];
}) {
  const { user } = await requireAdmin();
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();

  const detail = await getAdminUser(id);
  if (!detail) notFound();

  return (
    <>
      <PageHeader
        title={detail.profile.display_name ?? detail.profile.email}
        description={detail.profile.email}
      />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge>{detail.profile.role}</Badge>
            <Badge
              variant={
                detail.profile.status === "active"
                  ? "success"
                  : detail.profile.status === "suspended"
                    ? "warning"
                    : "error"
              }
            >
              {detail.profile.status}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Joined {formatUtc(detail.profile.created_at)}
          </p>
          <p className="text-sm">
            {detail.websiteCount} websites · {detail.requestCount} requests
          </p>
          <div className="space-y-2">
            {detail.websites.map((website) => (
              <Link
                key={website.id}
                href={`/admin/websites/${website.id}`}
                className="block text-sm font-medium text-primary"
              >
                {website.name} · {website.domain} · {website.status}
              </Link>
            ))}
          </div>
          <Link href="/admin/users" className="text-sm font-medium text-primary">
            Back to users
          </Link>
        </Card>
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Account actions</h2>
          <UserActions user={detail.profile} currentUserId={user.id} />
        </Card>
      </div>
    </>
  );
}

export default function AdminUserDetailPage({
  params,
}: PageProps<"/admin/users/[id]">) {
  return (
    <Suspense fallback={<LoadingState label="Loading user" />}>
      <AdminUserDetailContent params={params} />
    </Suspense>
  );
}
