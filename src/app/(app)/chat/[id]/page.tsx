import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SiteLink } from "@/components/ui/site-link";
import { RequestChat } from "@/features/requests/components/request-chat";
import { RequestStatusBadge } from "@/features/requests/components/status-badge";
import {
  isOpenRequest,
  ownSite,
  partnerParty,
  partnerSite,
  partyName,
  placementLabel,
} from "@/features/requests/party";
import {
  getRequest,
  listConversationSummaries,
  listMessages,
  markConversationRead,
} from "@/features/requests/queries";
import { requireProfile } from "@/lib/auth/dal";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Conversation",
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function ChatThread({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user, profile } = await requireProfile();
  const { id } = await params;
  if (!uuidPattern.test(id)) {
    notFound();
  }

  const request = await getRequest(id);
  if (!request) {
    notFound();
  }

  await markConversationRead(request.id);
  const [messages, conversations] = await Promise.all([
    listMessages(request.id),
    listConversationSummaries(),
  ]);
  const partner = partnerParty(request, user.id);
  const yours = ownSite(request, user.id);
  const theirs = partnerSite(request, user.id);
  const currentUserName = profile.display_name ?? "You";

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          title={partyName(partner)}
          description={`Conversation about “${request.anchor_text}”`}
        />
        <RequestStatusBadge status={request.status} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[16rem_1fr_18rem]">
        <Card className="hidden space-y-3 xl:block">
          <h2 className="text-sm font-semibold">Conversations</h2>
          <div className="space-y-2">
            {conversations.slice(0, 12).map((conversation) => {
              const name = partyName(partnerParty(conversation, user.id));
              const active = conversation.id === request.id;
              return (
                <Link
                  key={conversation.id}
                  href={`/chat/${conversation.id}`}
                  className={`block rounded-xl border px-3 py-2 text-sm ${
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <span className="block font-medium">{name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {partnerSite(conversation, user.id)?.domain ?? "Website"}
                  </span>
                </Link>
              );
            })}
          </div>
          <Link href="/chat" className="text-sm font-medium text-primary">
            All conversations
          </Link>
        </Card>
        <Card>
          <div className="mb-4 space-y-1">
            <p className="text-sm">
              Partner website:{" "}
              <SiteLink
                name={theirs?.name}
                url={theirs?.url}
                domain={theirs?.domain}
              />
            </p>
            <p className="text-sm">
              Your website:{" "}
              <SiteLink
                name={yours?.name}
                url={yours?.url}
                domain={yours?.domain}
              />
            </p>
          </div>
          <RequestChat
            requestId={request.id}
            currentUserId={user.id}
            currentUserName={currentUserName}
            partnerName={partyName(partner)}
            initialMessages={messages}
            canSend={isOpenRequest(request.status)}
          />
        </Card>
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold">Request context</h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Anchor text
              </dt>
              <dd>{request.anchor_text}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Target page
              </dt>
              <dd className="break-all">{request.target_page_url}</dd>
            </div>
            {request.return_page_url ? (
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Return page
                </dt>
                <dd className="break-all">{request.return_page_url}</dd>
              </div>
            ) : null}
            {request.return_anchor_text ? (
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Return anchor
                </dt>
                <dd>{request.return_anchor_text}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Placement
              </dt>
              <dd>
                {placementLabel(request.placement_type)} · {request.rel_value}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Last update
              </dt>
              <dd>{formatUtc(request.updated_at)}</dd>
            </div>
          </dl>
          <div className="flex flex-col gap-2">
            <Link href={`/requests/${request.id}`}>
              <Button className="w-full" variant="secondary">
                Open request
              </Button>
            </Link>
            <Link href="/chat">
              <Button className="w-full xl:hidden" variant="secondary">
                Back to chat
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </>
  );
}

export default function ChatThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<LoadingState label="Loading conversation" />}>
      <ChatThread params={params} />
    </Suspense>
  );
}
