import type {
  ExchangeRequest,
  LinkRel,
  RequestParty,
  RequestWebsite,
} from "@/features/requests/types";

export type PublishedLink = {
  id: string;
  request_id: string;
  publisher_website_id: string;
  page_url: string;
  target_url: string;
  anchor_text: string;
  agreed_rel: LinkRel;
  last_rel: string | null;
  is_live: boolean;
  last_checked_at: string | null;
  created_at: string;
  direction?: "outbound" | "return";
};

export type LinkCheck = {
  id: string;
  link_id: string;
  checked_at: string;
  http_status: number | null;
  found: boolean;
  rel_value: string | null;
  error: string | null;
};

export type LinkRequestSummary = Pick<
  ExchangeRequest,
  | "id"
  | "status"
  | "requester_id"
  | "recipient_id"
  | "placement_type"
  | "rel_value"
  | "target_page_url"
  | "published_url"
> & {
  requester_site: RequestWebsite | null;
  target_site: RequestWebsite | null;
  requester_profile: RequestParty | null;
  recipient_profile: RequestParty | null;
};

export type DetailedLink = PublishedLink & {
  publisher_site: RequestWebsite | null;
  request: LinkRequestSummary | null;
};
