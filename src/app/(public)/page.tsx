import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Link2,
  MessageSquare,
  ShieldCheck,
  Store,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Home",
  description: siteConfig.description,
  alternates: { canonical: "/" },
};

const steps = [
  {
    title: "Add and verify a website",
    body: "Submit the site you own, then prove control with a meta tag or DNS TXT record.",
  },
  {
    title: "Find a relevant partner",
    body: "Search the marketplace by niche, placement type, language, country, and self-reported metrics.",
  },
  {
    title: "Agree on the placement",
    body: "Choose a guest post or link insert, then set the target page, anchor text, and rel value.",
  },
  {
    title: "Publish and confirm",
    body: "After the link is live, LinkBridge checks the page and records the rel value.",
  },
];

const features = [
  {
    icon: ShieldCheck,
    title: "Ownership checks",
    body: "Only verified sites can enter review. Duplicate domains are blocked.",
  },
  {
    icon: Store,
    title: "Searchable marketplace",
    body: "Filter approved websites by placement type and preferred rel, then open a details page before you send a request.",
  },
  {
    icon: MessageSquare,
    title: "Request chat",
    body: "The two parties on a request can discuss the placement in a private thread.",
  },
  {
    icon: Link2,
    title: "Link monitoring",
    body: "Scheduled checks confirm the link is still present and notify both users if it disappears.",
  },
];

const faqs = [
  {
    question: "Who can list a website?",
    answer:
      "The person who controls the domain. LinkBridge asks for a meta tag or DNS TXT record before a site can be approved.",
  },
  {
    question: "Are traffic and domain rating verified?",
    answer:
      "Metrics stay labelled self-reported unless they are fetched from a real data provider.",
  },
  {
    question: "Which rel values are supported?",
    answer:
      "Every agreement can specify sponsored or nofollow. The agreed value is shown on the request and checked after publication.",
  },
  {
    question: "Who approves listings?",
    answer:
      "Editors review website submissions before they appear in the marketplace.",
  },
];

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: siteConfig.name,
      description: siteConfig.description,
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ],
};

export default function HomePage() {
  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <section className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-2 md:items-center md:py-24">
          <div>
            <Badge variant="primary">Verified collaboration</Badge>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-foreground md:text-5xl">
              Arrange guest posts and backlinks with a clear agreement.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
              {siteConfig.description} Each placement records the target page,
              anchor text, and rel value before work begins.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register">
                <Button size="lg">Create account</Button>
              </Link>
              <Link href="/guidelines">
                <Button size="lg" variant="secondary">
                  Read the guidelines
                </Button>
              </Link>
            </div>
          </div>
          <Card className="space-y-4">
            <p className="text-sm font-medium text-foreground">
              What every agreement includes
            </p>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {[
                "The websites on both sides of the request",
                "A guest post or link insert placement",
                "The target page and proposed anchor text",
                "A required rel value: sponsored or nofollow",
                "A later check that the published link is still live",
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          LinkBridge keeps the collaboration steps in one place, from ownership
          checks through publication.
        </p>
        <ol className="mt-8 grid gap-4 md:grid-cols-2">
          {steps.map((step, index) => (
            <li key={step.title}>
              <Card className="h-full">
                <p className="text-sm font-medium text-primary">
                  Step {index + 1}
                </p>
                <h3 className="mt-2 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {step.body}
                </p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-semibold tracking-tight">Features</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {features.map((feature) => (
              <Card key={feature.title}>
                <feature.icon
                  className="h-5 w-5 text-primary"
                  aria-hidden="true"
                />
                <h3 className="mt-3 text-lg font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {feature.body}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-semibold tracking-tight">FAQ</h2>
        <div className="mt-6 space-y-3">
          {faqs.map((faq) => (
            <details
              key={faq.question}
              className="rounded-xl border border-border bg-card px-4 py-3"
            >
              <summary className="cursor-pointer text-sm font-medium text-foreground">
                {faq.question}
              </summary>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
