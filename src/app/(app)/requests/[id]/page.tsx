import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SiteLink } from "@/components/ui/site-link";
import { PublishLinkForm } from "@/features/links/components/publish-form";
import { getLinksForRequest } from "@/features/links/queries";
import { CompleteRequestButton } from "@/features/moderation/components/complete-button";
import { DisputeForm } from "@/features/moderation/components/dispute-form";
import { ReviewForm } from "@/features/moderation/components/review-form";
import { listReviewsForRequest } from "@/features/moderation/queries";
import { RequestDecisionButtons } from "@/features/requests/components/decision-buttons";
import { RequestStatusBadge } from "@/features/requests/components/status-badge";
import {
  partnerParty,
  partyName,
  placementLabel,
} from "@/features/requests/party";
import { getRequest } from "@/features/requests/queries";
import { DeadlineForm } from "@/features/workflow/components/deadline-form";
import { getDeadlineForRequest } from "@/features/workflow/queries";
import { TrustBadge } from "@/features/trust/components/trust-badge";
import { getTrustResult } from "@/features/trust/queries";
import { requireProfile } from "@/lib/auth/dal";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Request details",
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function RequestDetailContent({
  params,
}: {
  params: PageProps<"/requests/[id]">["params"];
}) {
  const { user } = await requireProfile();
  const { id } = await params;
  if (!uuidPattern.test(id)) {
    notFound();
  }

  const request = await getRequest(id);
  if (!request) {
    notFound();
  }

  const links = await getLinksForRequest(request.id);
  const outboundLink = links.find(
    (item) => item.publisher_website_id === request.target_website_id,
  );
  const returnLink = links.find(
    (item) => item.publisher_website_id === request.requester_website_id,
  );
  const { reviews, ownReview } = await listReviewsForRequest(request.id);
  const isRequester = request.requester_id === user.id;
  const isRecipient = request.recipient_id === user.id;
  const partner = partnerParty(request, user.id);
  const canPublish =
    isRecipient &&
    ["accepted", "published", "verified"].includes(request.status);
  const canPublishReturn =
    isRequester &&
    Boolean(request.return_page_url) &&
    ["accepted", "published", "verified"].includes(request.status);
  const canDispute = ["accepted", "published", "verified"].includes(
    request.status,
  );
  const partnerTrust = partner ? await getTrustResult(partner.id) : null;
  const deadline = await getDeadlineForRequest(request.id);

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          title={request.anchor_text}
          description={`Agreement with ${partyName(partner)} · ${placementLabel(request.placement_type)}`}
        />
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <RequestStatusBadge status={request.status} />
          {partnerTrust ? <TrustBadge trust={partnerTrust} /> : null}
        </div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={`/chat/${request.id}`}>
          <Button>Open chat</Button>
        </Link>
        {["accepted", "published", "verified", "completed"].includes(request.status) ? (
          <Link href={`/requests/${request.id}/article`}>
            <Button variant="secondary">Open article</Button>
          </Link>
        ) : null}
        {links.map((link) => (
          <Link key={link.id} href={`/links/${link.id}`}>
            <Button variant="secondary">
              {link.direction === "return" ? "Open return link" : "Open active link"}
            </Button>
          </Link>
        ))}
        <Link href="/requests">
          <Button variant="secondary">Back to requests</Button>
        </Link>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold">Placement agreement</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Your role
              </dt>
              <dd className="text-sm">{isRequester ? "Requester" : "Publisher"}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Partner
              </dt>
              <dd className="text-sm">{partyName(partner)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Requester website
              </dt>
              <dd className="text-sm">
                <SiteLink
                  name={request.requester_site?.name}
                  url={request.requester_site?.url}
                  domain={request.requester_site?.domain}
                />
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Publisher website
              </dt>
              <dd className="text-sm">
                <SiteLink
                  name={request.target_site?.name}
                  url={request.target_site?.url}
                  domain={request.target_site?.domain}
                />
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Target page
              </dt>
              <dd className="break-all text-sm">{request.target_page_url}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Placement type
              </dt>
              <dd className="text-sm">{placementLabel(request.placement_type)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Rel value
              </dt>
              <dd className="text-sm">{request.rel_value}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Created
              </dt>
              <dd className="text-sm">{formatUtc(request.created_at)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Last update
              </dt>
              <dd className="text-sm">{formatUtc(request.updated_at)}</dd>
            </div>
            {request.return_page_url ? (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Return page
                </dt>
                <dd className="break-all text-sm">{request.return_page_url}</dd>
              </div>
            ) : null}
            {request.return_anchor_text ? (
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Return anchor
                </dt>
                <dd className="text-sm">{request.return_anchor_text}</dd>
              </div>
            ) : null}
            {request.message ? (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Opening note
                </dt>
                <dd className="text-sm leading-6">{request.message}</dd>
              </div>
            ) : null}
            {request.dispute_reason ? (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Dispute
                </dt>
                <dd className="text-sm leading-6">{request.dispute_reason}</dd>
              </div>
            ) : null}
          </dl>
        </Card>
        <div className="space-y-4">
          <Card className="space-y-4">
            <h2 className="text-lg font-semibold">Next action</h2>
            <p className="text-sm leading-6 text-muted-foreground">
              Accept or reject a pending request here. After it is accepted, both
              owners submit their live pages. The system checks that each link is
              on the page. Messages stay in Chat.
            </p>
            {request.published_url ? (
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Publisher page
                </p>
                <p className="break-all text-sm">{request.published_url}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {outboundLink?.is_live
                    ? "Latest check: live and matching the agreement."
                    : "Latest check: the publisher link is not verified yet."}
                </p>
              </div>
            ) : null}
            {request.return_published_url ? (
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Return page
                </p>
                <p className="break-all text-sm">{request.return_published_url}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {returnLink?.is_live
                    ? "Latest check: live and matching the agreement."
                    : "Latest check: the return link is not verified yet."}
                </p>
              </div>
            ) : null}
            {["accepted", "published", "verified"].includes(request.status) ? (
              <dl className="grid gap-2 text-sm">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                    Publisher link
                  </dt>
                  <dd>
                    {outboundLink?.is_live
                      ? "Verified live"
                      : request.published_url
                        ? "Submitted, waiting for a passing check"
                        : isRecipient
                          ? "Submit the page where you placed their link"
                          : "Waiting for the publisher"}
                  </dd>
                </div>
                {request.return_page_url ? (
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      Return link
                    </dt>
                    <dd>
                      {returnLink?.is_live
                        ? "Verified live"
                        : request.return_published_url
                          ? "Submitted, waiting for a passing check"
                          : isRequester
                            ? "Submit the page where you placed their link"
                            : "Waiting for the requester"}
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : null}
            {canPublish ? (
              <PublishLinkForm
                requestId={request.id}
                defaultUrl={request.published_url ?? request.target_page_url}
                linkId={outboundLink?.id}
                side="outbound"
                label="Your published page URL"
              />
            ) : null}
            {canPublishReturn ? (
              <PublishLinkForm
                requestId={request.id}
                defaultUrl={request.return_published_url ?? request.return_page_url ?? ""}
                linkId={returnLink?.id}
                side="return"
                label="Your return page URL"
              />
            ) : null}
            <RequestDecisionButtons
              requestId={request.id}
              status={request.status}
              isRequester={isRequester}
              isRecipient={isRecipient}
            />
            {request.status === "verified" ? (
              <CompleteRequestButton requestId={request.id} />
            ) : null}
            {canDispute ? <DisputeForm requestId={request.id} /> : null}
            {["accepted", "published", "verified"].includes(request.status) ? (
              <DeadlineForm requestId={request.id} dueAt={deadline?.due_at} />
            ) : null}
          </Card>
          {request.status === "completed" ? (
            <Card className="space-y-3">
              <h2 className="text-lg font-semibold">Reviews</h2>
              {reviews.length === 0 ? (
                <p className="text-sm text-muted-foreground">No reviews yet.</p>
              ) : (
                reviews.map((review) => (
                  <p key={review.id} className="text-sm">
                    {review.rating}/5
                    {review.comment ? ` · ${review.comment}` : ""}
                  </p>
                ))
              )}
              {ownReview ? (
                <p className="text-sm text-muted-foreground">
                  You already reviewed this request.
                </p>
              ) : (
                <ReviewForm requestId={request.id} />
              )}
            </Card>
          ) : (
            <Card>
              <div className="flex flex-wrap gap-2">
                <Badge>{placementLabel(request.placement_type)}</Badge>
                <Badge variant="warning">{request.rel_value}</Badge>
              </div>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Need to discuss the page, anchor, or timing? Open the Chat
                module for this request.
              </p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

export default function RequestDetailPage({
  params,
}: PageProps<"/requests/[id]">) {
  return (
    <Suspense fallback={<LoadingState label="Loading request" />}>
      <RequestDetailContent params={params} />
    </Suspense>
  );
}
