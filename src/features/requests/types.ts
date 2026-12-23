export type RequestStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "cancelled"
  | "published"
  | "verified"
  | "completed"
  | "disputed";

export type LinkRel = "sponsored" | "nofollow";
export type PlacementType = "guest_post" | "link_insert";

export type RequestWebsite = {
  id: string;
  name: string;
  domain: string;
  url: string;
};

export type RequestParty = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
};

export type ExchangeRequest = {
  id: string;
  requester_id: string;
  recipient_id: string;
  requester_website_id: string;
  target_website_id: string;
  target_page_url: string;
  anchor_text: string;
  message: string | null;
  rel_value: LinkRel;
  placement_type: PlacementType;
  status: RequestStatus;
  published_url: string | null;
  return_page_url: string | null;
  return_anchor_text: string | null;
  return_published_url: string | null;
  dispute_reason: string | null;
  dispute_opened_by: string | null;
  created_at: string;
  updated_at: string;
  requester_site: RequestWebsite | null;
  target_site: RequestWebsite | null;
  requester_profile: RequestParty | null;
  recipient_profile: RequestParty | null;
};

export type RequestMessage = {
  id: string;
  request_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
};

export type RequestBox = "all" | "sent" | "received";

export type ConversationSummary = ExchangeRequest & {
  last_message: RequestMessage | null;
  unread_count: number;
  message_count: number;
};
