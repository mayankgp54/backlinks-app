import "server-only";

import { inspectPublishedHtml, type LinkCheckResult } from "@/lib/links/inspect";
import { safeFetchHtml } from "@/lib/security/ssrf";

export type { LinkCheckResult };

export async function checkPublishedLink(input: {
  pageUrl: string;
  targetDomain: string;
  anchorText: string;
  agreedRel: "sponsored" | "nofollow";
}): Promise<LinkCheckResult> {
  try {
    const html = await safeFetchHtml(input.pageUrl);
    return inspectPublishedHtml({
      html,
      pageUrl: input.pageUrl,
      targetDomain: input.targetDomain,
      anchorText: input.anchorText,
      agreedRel: input.agreedRel,
    });
  } catch (caught) {
    return {
      found: false,
      httpStatus: null,
      relValue: null,
      error:
        caught instanceof Error ? caught.message : "The page could not be checked.",
    };
  }
}
