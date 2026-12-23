import type { Metadata } from "next";

import { LegalPage } from "@/components/layout/legal-page";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How LinkBridge collects, uses, and protects account and listing data.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="23 December 2026">
      <section>
        <h2>Information we collect</h2>
        <p>
          LinkBridge stores account details, website listings, requests,
          messages, reviews, and notification records needed to run the
          collaboration workflow.
        </p>
      </section>
      <section>
        <h2>How information is used</h2>
        <p>
          Data is used to verify ownership, review listings, deliver requests
          and messages, check published links, and send in-app or email
          notifications about those events.
        </p>
      </section>
      <section>
        <h2>Sharing</h2>
        <p>
          Marketplace visitors can see approved listing details. Chat messages
          are visible only to the two parties on a request. Service providers
          that host authentication, storage, or email may process data on our
          behalf.
        </p>
      </section>
      <section>
        <h2>Your choices</h2>
        <p>
          You can update profile information and request account deletion from
          settings. Contact the team if you need a copy of the data tied to
          your account.
        </p>
      </section>
    </LegalPage>
  );
}
