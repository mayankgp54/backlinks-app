import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConversationCard } from "@/features/chat/components/conversation-card";
import { chatHref, parseChatFilters } from "@/features/chat/params";
import {
  isOpenRequest,
  partnerParty,
  partnerSite,
  partyName,
} from "@/features/requests/party";
import { listConversationSummaries } from "@/features/requests/queries";
import { requireProfile } from "@/lib/auth/dal";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Chat",
};

async function ChatInbox({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { user } = await requireProfile();
  const filters = parseChatFilters(await searchParams);
  const conversations = await listConversationSummaries();
  const query = filters.q.toLowerCase();

  const visible = conversations.filter((conversation) => {
    if (filters.filter === "open" && !isOpenRequest(conversation.status)) {
      return false;
    }
    if (filters.filter === "closed" && isOpenRequest(conversation.status)) {
      return false;
    }
    if (filters.filter === "unread" && conversation.unread_count === 0) {
      return false;
    }
    if (!query) return true;
    const partner = partnerParty(conversation, user.id);
    const site = partnerSite(conversation, user.id);
    const haystack = [
      partyName(partner),
      site?.name,
      site?.domain,
      site?.url,
      conversation.anchor_text,
      conversation.last_message?.body,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });

  return (
    <>
      <PageHeader
        title="Chat"
        description="Talk with the other website owner. Each thread belongs to one placement request."
      />
      <form
        method="get"
        action="/chat"
        className="mb-4 grid gap-3 rounded-2xl border border-border bg-card p-4 md:grid-cols-[1fr_auto]"
      >
        <Input
          name="q"
          defaultValue={filters.q}
          placeholder="Search by partner name, website URL, or anchor text"
          aria-label="Search conversations"
        />
        {filters.filter !== "all" ? (
          <input type="hidden" name="filter" value={filters.filter} />
        ) : null}
        <Button type="submit">Search</Button>
      </form>
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            ["all", "All"],
            ["open", "Open"],
            ["closed", "Closed"],
            ["unread", "Unread"],
          ] as const
        ).map(([value, label]) => (
          <Link
            key={value}
            href={chatHref({ q: filters.q, filter: value })}
            className={cn(
              "rounded-lg border px-3 py-2 text-sm font-medium",
              filters.filter === value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </div>
      {visible.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" aria-hidden="true" />}
          title={
            conversations.length === 0
              ? "No conversations yet"
              : "No matching conversations"
          }
          description="A conversation opens when you send or receive a placement request."
          action={
            <Link
              href="/marketplace"
              className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Browse marketplace
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4">
          {visible.map((conversation) => (
            <ConversationCard
              key={conversation.id}
              conversation={conversation}
              userId={user.id}
            />
          ))}
        </div>
      )}
    </>
  );
}

export default function ChatPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<LoadingState label="Loading conversations" />}>
      <ChatInbox searchParams={searchParams} />
    </Suspense>
  );
}
