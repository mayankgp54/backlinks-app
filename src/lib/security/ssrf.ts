import "server-only";

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

import { isPrivateIp } from "@/lib/security/ip";

export { isPrivateIp };

const BLOCKED_HOSTS = new Set([
  "localhost",
  "metadata.google.internal",
  "metadata.google.com",
]);

export async function assertPublicHostname(hostname: string) {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");

  if (!host || BLOCKED_HOSTS.has(host) || host.endsWith(".localhost") || host.endsWith(".local")) {
    throw new Error("That host cannot be checked.");
  }

  if (isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error("Private network addresses cannot be checked.");
    }
    return;
  }

  const records = await lookup(host, { all: true, verbatim: true });
  if (records.length === 0) {
    throw new Error("The domain could not be resolved.");
  }

  for (const record of records) {
    if (isPrivateIp(record.address)) {
      throw new Error("The domain resolves to a private address.");
    }
  }
}

export async function safeFetchHtml(startUrl: string) {
  let current = startUrl;

  for (let hop = 0; hop < 4; hop += 1) {
    const parsed = new URL(current);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Only http and https URLs can be checked.");
    }

    await assertPublicHostname(parsed.hostname);

    const response = await fetch(current, {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent": "LinkBridgeVerifier/1.0",
      },
    });

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location) {
        throw new Error("The site returned a redirect without a location.");
      }
      current = new URL(location, current).toString();
      continue;
    }

    if (!response.ok) {
      throw new Error(`The page returned HTTP ${response.status}.`);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      throw new Error("The page did not return HTML.");
    }

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > 1_000_000) {
      throw new Error("The page is too large to check.");
    }

    return new TextDecoder("utf-8").decode(buffer);
  }

  throw new Error("The site redirected too many times.");
}
