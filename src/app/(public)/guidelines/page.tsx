import type { Metadata } from "next";

import { LegalPage } from "@/components/layout/legal-page";

export const metadata: Metadata = {
  title: "Guidelines",
  description: "Listing, outreach, and placement rules for LinkBridge members.",
};

export default function GuidelinesPage() {
  return (
    <LegalPage title="Community guidelines" updated="23 December 2026">
      <section>
        <h2>List only sites you control</h2>
        <p>
          Verify ownership with the meta tag or DNS TXT record shown for your
          website. Do not submit directories, expired domains, or sites you
          cannot edit.
        </p>
      </section>
      <section>
        <h2>Describe the site honestly</h2>
        <p>
          Niche, language, country, traffic, and domain rating must match the
          site. Until a metric is fetched from a real API, it is shown as
          self-reported.
        </p>
      </section>
      <section>
        <h2>Keep agreements specific</h2>
        <p>
          Every request should name the target page, anchor text, and whether
          the link uses rel=&quot;sponsored&quot; or rel=&quot;nofollow&quot;. Publish the
          agreed value and leave the link reachable.
        </p>
      </section>
      <section>
        <h2>Verified badges and trust</h2>
        <p>
          A verified website badge means ownership was confirmed. A verified
          account badge needs an active account, at least one verified website,
          a trust score of 40 or higher, and no open quality flags. Trust uses
          verification, completion rate, reviews, response time, and report
          history. Spam or link-farm signals go to editor review and never ban
          an account automatically.
        </p>
      </section>
      <section>
        <h2>Respect other members</h2>
        <ul>
          <li>Send requests that match the partner site&apos;s topic.</li>
          <li>Keep chat limited to the placement being discussed.</li>
          <li>Report spam, abuse, or a missing link instead of retaliating.</li>
        </ul>
      </section>
    </LegalPage>
  );
}
