import { normalizeDomain } from "@/lib/websites/domain";

export type LinkCheckResult = {
  found: boolean;
  httpStatus: number | null;
  relValue: string | null;
  error: string | null;
};

type ParsedAnchor = {
  href: string;
  rel: string;
  text: string;
};

function decodeEntities(value: string) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function visibleText(html: string) {
  return decodeEntities(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function attribute(tag: string, name: string) {
  const match = tag.match(
    new RegExp(`${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"),
  );
  return match?.[2] ?? match?.[3] ?? match?.[4] ?? "";
}

export function parseAnchors(html: string): ParsedAnchor[] {
  const anchors: ParsedAnchor[] = [];
  const pattern = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let match = pattern.exec(html);

  while (match) {
    anchors.push({
      href: attribute(match[1] ?? "", "href"),
      rel: attribute(match[1] ?? "", "rel").toLowerCase(),
      text: visibleText(match[2] ?? ""),
    });
    match = pattern.exec(html);
  }

  return anchors;
}

function sameDomain(href: string, pageUrl: string, domain: string) {
  try {
    const resolved = new URL(href, pageUrl);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return false;
    }
    return normalizeDomain(resolved.hostname) === normalizeDomain(domain);
  } catch {
    return false;
  }
}

function relTokens(rel: string) {
  return rel.split(/\s+/).filter(Boolean);
}

export function inspectPublishedHtml(input: {
  html: string;
  pageUrl: string;
  targetDomain: string;
  anchorText: string;
  agreedRel: "sponsored" | "nofollow";
}): LinkCheckResult {
  const anchors = parseAnchors(input.html).filter((anchor) =>
    sameDomain(anchor.href, input.pageUrl, input.targetDomain),
  );

  if (anchors.length === 0) {
    return {
      found: false,
      httpStatus: 200,
      relValue: null,
      error: "No link to the requester website was found on that page.",
    };
  }

  const expectedAnchor = input.anchorText.trim().toLowerCase();
  const anchorMatch = anchors.find(
    (anchor) => anchor.text.toLowerCase() === expectedAnchor,
  );

  if (!anchorMatch) {
    return {
      found: false,
      httpStatus: 200,
      relValue: anchors[0]?.rel || null,
      error: "A link to the requester website was found, but the anchor text does not match.",
    };
  }

  if (!relTokens(anchorMatch.rel).includes(input.agreedRel)) {
    return {
      found: false,
      httpStatus: 200,
      relValue: anchorMatch.rel || null,
      error: `The link was found, but rel="${input.agreedRel}" is missing.`,
    };
  }

  return {
    found: true,
    httpStatus: 200,
    relValue: anchorMatch.rel || input.agreedRel,
    error: null,
  };
}
