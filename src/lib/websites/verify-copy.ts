export const META_NAME = "linkbridge-verify";
export const DNS_PREFIX = "linkbridge-verify=";

export function metaTagSnippet(token: string) {
  return `<meta name="${META_NAME}" content="${token}" />`;
}

export function dnsTxtSnippet(token: string) {
  return `${DNS_PREFIX}${token}`;
}
