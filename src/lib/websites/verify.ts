import "server-only";

import { resolveTxt } from "node:dns/promises";

import { safeFetchHtml } from "@/lib/security/ssrf";
import { META_NAME, dnsTxtSnippet } from "@/lib/websites/verify-copy";

export { dnsTxtSnippet, metaTagSnippet } from "@/lib/websites/verify-copy";

function hasMetaToken(html: string, token: string) {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]*name=["']${META_NAME}["'][^>]*content=["']${escaped}["'][^>]*>`,
      "i",
    ),
    new RegExp(
      `<meta[^>]*content=["']${escaped}["'][^>]*name=["']${META_NAME}["'][^>]*>`,
      "i",
    ),
  ];
  return patterns.some((pattern) => pattern.test(html));
}

export async function verifyMetaTag(homepageUrl: string, token: string) {
  const html = await safeFetchHtml(homepageUrl);
  if (!hasMetaToken(html, token)) {
    throw new Error("The verification meta tag was not found on the homepage.");
  }
}

export async function verifyDnsTxt(domain: string, token: string) {
  let records: string[][] = [];

  try {
    records = await resolveTxt(domain);
  } catch {
    throw new Error("No TXT records were found for this domain.");
  }

  const expected = dnsTxtSnippet(token);
  const values = records.map((parts) => parts.join(""));
  if (!values.includes(expected)) {
    throw new Error("The verification TXT record was not found.");
  }
}
