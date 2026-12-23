import type { Metadata } from "next";

import { LegalPage } from "@/components/layout/legal-page";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms for using LinkBridge to list websites and arrange placements.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="23 December 2026">
      <section>
        <h2>Using LinkBridge</h2>
        <p>
          You may use LinkBridge to list websites you control and to arrange
          guest posts or backlink placements with other members. You must
          provide accurate account and website information.
        </p>
      </section>
      <section>
        <h2>Website listings</h2>
        <p>
          A listing must describe a site you own or are authorised to manage.
          Duplicate domains are not allowed. Editors may reject or remove a
          listing that is misleading, unsafe, or outside the guidelines.
        </p>
      </section>
      <section>
        <h2>Agreements between members</h2>
        <p>
          A request records the target page, anchor text, message, and rel
          value. Supported rel values are sponsored and nofollow. Members are
          responsible for publishing only what they agreed.
        </p>
      </section>
      <section>
        <h2>Acceptable use</h2>
        <ul>
          <li>Do not list a domain you do not control.</li>
          <li>Do not submit malware, illegal content, or deceptive metrics.</li>
          <li>Do not harass other members or send unsolicited spam requests.</li>
        </ul>
      </section>
    </LegalPage>
  );
}
