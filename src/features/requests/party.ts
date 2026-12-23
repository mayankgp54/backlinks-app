import type {
  ExchangeRequest,
  PlacementType,
  RequestParty,
  RequestWebsite,
} from "@/features/requests/types";

export function partyName(party?: RequestParty | null, fallback = "Partner") {
  const name = party?.display_name?.trim();
  return name && name.length > 0 ? name : fallback;
}

export function placementLabel(type: PlacementType) {
  return type === "link_insert" ? "Link insert" : "Guest post";
}

export function isOpenRequest(status: ExchangeRequest["status"]) {
  return ["pending", "accepted", "published", "verified", "disputed"].includes(
    status,
  );
}

export function partnerId(request: ExchangeRequest, userId: string) {
  return request.requester_id === userId
    ? request.recipient_id
    : request.requester_id;
}

export function partnerParty(request: ExchangeRequest, userId: string) {
  return request.requester_id === userId
    ? request.recipient_profile
    : request.requester_profile;
}

export function ownSite(request: ExchangeRequest, userId: string) {
  return request.requester_id === userId
    ? request.requester_site
    : request.target_site;
}

export function partnerSite(request: ExchangeRequest, userId: string) {
  return request.requester_id === userId
    ? request.target_site
    : request.requester_site;
}

export function siteLabel(site?: RequestWebsite | null, fallback = "Website") {
  if (!site) return fallback;
  return `${site.name} · ${site.domain}`;
}
