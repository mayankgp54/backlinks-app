export function normalizeWebsiteUrl(input: string) {
  const trimmed = input.trim();
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  const url = new URL(withProtocol);

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Enter a valid http or https URL.");
  }

  url.hash = "";
  url.username = "";
  url.password = "";

  const domain = normalizeDomain(url.hostname);
  url.hostname = domain;
  url.pathname = url.pathname === "/" ? "/" : url.pathname.replace(/\/+$/, "");

  return {
    url: url.toString().replace(/\/$/, url.pathname === "/" ? "" : ""),
    domain,
    origin: `${url.protocol}//${domain}`,
  };
}

export function normalizeDomain(hostname: string) {
  return hostname.trim().toLowerCase().replace(/\.$/, "").replace(/^www\./, "");
}
