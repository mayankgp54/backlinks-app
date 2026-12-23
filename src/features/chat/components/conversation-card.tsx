import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SiteLink } from "@/components/ui/site-link";
import { RequestStatusBadge } from "@/features/requests/components/status-badge";
import {
  partnerParty,
  partnerSite,
  partyName,
  placementLabel,
} from "@/features/requests/party";
import type { ConversationSummary } from "@/features/requests/types";
import { formatUtc } from "@/lib/format";

export function ConversationCard({
  conversation,
  userId,
}: {
  conversation: ConversationSummary;
  userId: string;
}) {
  const partner = partnerParty(conversation, userId);
  const theirs = partnerSite(conversation, userId);
  const preview =
    conversation.last_message?.body ??
    conversation.message ??
    "No messages yet. Open the thread to start.";

  return (
    <Card className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href={`/chat/${conversation.id}`}
            className="text-lg font-semibold text-foreground hover:text-primary"
          >
            {partyName(partner)}
          </Link>
          <p className="mt-1 text-sm">
            <SiteLink
              name={theirs?.name}
              url={theirs?.url}
              domain={theirs?.domain}
            />
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {conversation.unread_count > 0 ? (
            <Badge variant="primary">{conversation.unread_count} unread</Badge>
          ) : null}
          <RequestStatusBadge status={conversation.status} />
        </div>
      </div>
      <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
        {preview}
      </p>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge>{placementLabel(conversation.placement_type)}</Badge>
        <span>{conversation.anchor_text}</span>
        <span>
          {conversation.last_message
            ? formatUtc(conversation.last_message.created_at)
            : formatUtc(conversation.updated_at)}
        </span>
        <span>
          {conversation.message_count}{" "}
          {conversation.message_count === 1 ? "message" : "messages"}
        </span>
      </div>
    </Card>
  );
}
