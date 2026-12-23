import type { Metadata } from "next";
import Link from "next/link";
import { Globe, Inbox, Link2, Store } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { DashboardCharts } from "@/features/dashboard/components/dashboard-charts";
import { OnboardingChecklist } from "@/features/dashboard/components/onboarding-checklist";
import { listOwnLinks } from "@/features/links/queries";
import { countUnreadNotifications } from "@/features/notifications/queries";
import { getUserPreferences } from "@/features/preferences/queries";
import { RequestStatusBadge } from "@/features/requests/components/status-badge";
import { partnerParty, partyName } from "@/features/requests/party";
import { listRequests } from "@/features/requests/queries";
import { WebsiteStatusBadge } from "@/features/websites/components/status-badge";
import { listOwnWebsites } from "@/features/websites/queries";
import { requireProfile } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const { profile, user } = await requireProfile();
  const [websites, requests, links, unread, preferences] = await Promise.all([
    listOwnWebsites(),
    listRequests("all"),
    listOwnLinks(),
    countUnreadNotifications(),
    getUserPreferences(),
  ]);
  const name = profile.display_name ?? profile.email;
  const approved = websites.filter((site) => site.status === "approved").length;
  const needsAction = websites.filter((site) =>
    ["unverified", "rejected"].includes(site.status),
  ).length;
  const incoming = requests.filter(
    (request) => request.recipient_id === user.id && request.status === "pending",
  ).length;
  const liveLinks = links.filter((link) => link.is_live).length;
  const recentRequests = requests.slice(0, 4);
  const nextStep =
    websites.length === 0
      ? {
          title: "Add your first website",
          body: "List a domain you control, then verify ownership.",
          href: "/websites/new",
          label: "Add website",
        }
      : needsAction > 0
        ? {
            title: "Finish website verification",
            body: "Unverified or rejected sites cannot appear in the marketplace.",
            href: "/websites",
            label: "Open my websites",
          }
        : approved === 0
          ? {
              title: "Wait for editor review",
              body: "Verified sites stay pending until an editor approves them.",
              href: "/websites",
              label: "Check listing status",
            }
          : incoming > 0
            ? {
                title: "Review incoming requests",
                body: `${incoming} pending ${incoming === 1 ? "request needs" : "requests need"} a decision.`,
                href: "/requests?box=received&status=pending",
                label: "Open requests",
              }
            : {
                title: "Find a collaboration partner",
                body: "Browse approved websites and send a link exchange request.",
                href: "/marketplace",
                label: "Open marketplace",
              };

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Signed in as ${name}. Use the shortcuts below to move from listing a site to confirming a live link.`}
        actions={
          <>
            <Link href="/websites/new">
              <Button>Add website</Button>
            </Link>
            <Link href="/marketplace">
              <Button variant="secondary">Find partners</Button>
            </Link>
          </>
        }
      />
      <OnboardingChecklist
        dismissed={Boolean(preferences.onboarding.dismissed)}
        items={[
          {
            id: "profile",
            label: "Add a display name",
            done: Boolean(profile.display_name),
            href: "/profile",
          },
          {
            id: "website",
            label: "Add your first website",
            done: websites.length > 0,
            href: "/websites/new",
          },
          {
            id: "verify",
            label: "Verify a website",
            done: websites.some((site) => Boolean(site.verified_at)),
            href: "/websites",
          },
          {
            id: "marketplace",
            label: "Visit the marketplace",
            done: Boolean(preferences.onboarding.visitedMarketplace),
            href: "/marketplace",
          },
          {
            id: "request",
            label: "Send or receive a request",
            done: requests.length > 0,
            href: "/marketplace",
          },
        ]}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Websites" value={websites.length} hint={`${approved} approved`} href="/websites" />
        <StatCard label="Incoming requests" value={incoming} hint="Waiting for your decision" href="/requests?box=received" />
        <StatCard label="Live links" value={liveLinks} hint={`${links.length} tracked placements`} href="/links" />
        <StatCard label="Unread alerts" value={unread} hint="Request, chat, and link updates" href="/notifications" />
      </div>
      <DashboardCharts
        requestStatus={[
          "pending",
          "accepted",
          "published",
          "verified",
          "completed",
          "disputed",
        ].map((status) => ({
          name: status,
          value: requests.filter((request) => request.status === status).length,
        }))}
        websiteStatus={["unverified", "pending", "approved", "rejected"].map(
          (status) => ({
            name: status,
            value: websites.filter((site) => site.status === status).length,
          }),
        )}
        linkHealth={[
          { name: "Live", value: liveLinks },
          { name: "Needs attention", value: links.length - liveLinks },
        ]}
      />
      <div className="mb-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <p className="text-sm font-medium text-primary">Next step</p>
          <h2 className="mt-2 text-lg font-semibold">{nextStep.title}</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{nextStep.body}</p>
          <Link href={nextStep.href} className="mt-4 inline-flex">
            <Button>{nextStep.label}</Button>
          </Link>
        </Card>
        <Card>
          <h2 className="text-lg font-semibold">Quick links</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {[
              { href: "/websites", label: "My websites", icon: Globe },
              { href: "/marketplace", label: "Marketplace", icon: Store },
              { href: "/requests", label: "Requests", icon: Inbox },
              { href: "/links", label: "Active links", icon: Link2 },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-2 rounded-xl border border-border px-3 py-3 text-sm font-medium hover:bg-muted"
              >
                <item.icon className="h-4 w-4 text-primary" aria-hidden="true" />
                {item.label}
              </Link>
            ))}
          </div>
        </Card>
      </div>
      {websites.length === 0 ? (
        <EmptyState
          title="No websites yet"
          description="Add a site you control to start verification and editor review."
          action={
            <Link href="/websites/new">
              <Button>Add website</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Your websites</h2>
              <Link href="/websites" className="text-sm font-medium text-primary">
                View all
              </Link>
            </div>
            <div className="space-y-3">
              {websites.slice(0, 4).map((website) => (
                <Link
                  key={website.id}
                  href={`/websites/${website.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-3 hover:bg-muted"
                >
                  <div>
                    <p className="font-medium">{website.name}</p>
                    <p className="text-sm text-muted-foreground">{website.domain}</p>
                  </div>
                  <WebsiteStatusBadge status={website.status} />
                </Link>
              ))}
            </div>
          </Card>
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Recent requests</h2>
              <Link href="/requests" className="text-sm font-medium text-primary">
                View all
              </Link>
            </div>
            {recentRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No requests yet. Open the marketplace to send the first one.
              </p>
            ) : (
              <div className="space-y-3">
                {recentRequests.map((request) => (
                  <Link
                    key={request.id}
                    href={`/requests/${request.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-3 hover:bg-muted"
                  >
                    <div>
                      <p className="font-medium">{request.anchor_text}</p>
                      <p className="text-sm text-muted-foreground">
                        {partyName(partnerParty(request, user.id))} ·{" "}
                        {request.requester_site?.domain} → {request.target_site?.domain}
                      </p>
                    </div>
                    <RequestStatusBadge status={request.status} />
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
