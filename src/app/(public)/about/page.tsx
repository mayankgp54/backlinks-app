import type { Metadata } from "next";

import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn how LinkBridge helps website owners collaborate on guest posts and backlinks.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">About LinkBridge</h1>
      <p className="mt-4 text-base leading-7 text-muted-foreground">
        LinkBridge is a collaboration platform for website owners who want to
        arrange guest posts and backlinks with a written agreement. The product
        focuses on ownership checks, editor review, and a later confirmation
        that the published link is still live.
      </p>
      <div className="mt-8 grid gap-4">
        <Card>
          <h2 className="text-lg font-semibold">What the platform is for</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Members list sites they control, review partner sites, and send
            requests that name the target page, anchor text, and rel value.
            Conversation stays attached to that request.
          </p>
        </Card>
        <Card>
          <h2 className="text-lg font-semibold">What LinkBridge does not do</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            LinkBridge does not sell links, invent traffic numbers, or treat
            self-reported metrics as verified data. Listings stay unpublished
            until an editor approves them.
          </p>
        </Card>
      </div>
    </div>
  );
}
