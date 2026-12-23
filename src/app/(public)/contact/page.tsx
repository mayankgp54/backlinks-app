import type { Metadata } from "next";

import { Card } from "@/components/ui/card";
import { ContactForm } from "@/features/contact/contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact LinkBridge about listings, abuse reports, and account issues.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Contact</h1>
      <p className="mt-4 text-base leading-7 text-muted-foreground">
        Use this page for listing questions, abuse reports, and account issues.
        The form checks your details now. Email delivery is not configured yet,
        so a valid message is not sent.
      </p>
      <Card className="mt-8">
        <h2 className="mb-4 text-lg font-semibold">Send a message</h2>
        <ContactForm />
      </Card>
      <div className="mt-8 grid gap-4">
        <Card>
          <h2 className="text-lg font-semibold">Listing and partnership questions</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Include the website URL, the page you want reviewed, and a short
            description of the issue.
          </p>
        </Card>
        <Card>
          <h2 className="text-lg font-semibold">Abuse and policy reports</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Report spam, misleading metrics, or a published link that does not
            match the agreed sponsored or nofollow value. Include the request
            details if you have them.
          </p>
        </Card>
      </div>
    </div>
  );
}
