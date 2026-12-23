export type AdminProfile = {
  id: string;
  email: string;
  display_name: string | null;
  role: "user" | "admin";
  status: "active" | "suspended" | "banned";
  created_at: string;
};

export type AdminWebsite = {
  id: string;
  owner_id: string;
  category_id: string | null;
  url: string;
  domain: string;
  name: string;
  niche: string | null;
  language: string;
  country: string;
  description: string | null;
  monthly_traffic: number | null;
  domain_rating: number | null;
  metrics_source: "self_reported" | "api";
  verification_method: "meta" | "dns" | null;
  verified_at: string | null;
  status: "unverified" | "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  created_at: string;
  owner: { email: string; display_name: string | null } | null;
  categories: { name: string; slug: string } | null;
};

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  active: boolean;
  created_at: string;
};

export type AdminReport = {
  id: string;
  reporter_id: string;
  reported_user_id: string | null;
  reported_website_id: string | null;
  reason: string;
  description: string | null;
  status: "open" | "under_review" | "resolved" | "dismissed";
  assigned_to: string | null;
  admin_notes: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  reporter: { email: string; display_name: string | null } | null;
  reported_user: { email: string; display_name: string | null } | null;
  reported_website: { name: string; domain: string } | null;
  assignee: { email: string; display_name: string | null } | null;
};

export type AdminDispute = {
  id: string;
  requester_id: string;
  recipient_id: string;
  anchor_text: string;
  rel_value: "sponsored" | "nofollow";
  status: "disputed";
  published_url: string | null;
  dispute_reason: string | null;
  dispute_opened_by: string | null;
  dispute_assigned_to: string | null;
  dispute_admin_notes: string | null;
  created_at: string;
  updated_at: string;
  requester_site: { name: string; domain: string } | null;
  target_site: { name: string; domain: string } | null;
  assignee: { email: string; display_name: string | null } | null;
};

export type AdminRequest = {
  id: string;
  requester_id: string;
  recipient_id: string;
  anchor_text: string;
  rel_value: "sponsored" | "nofollow";
  status:
    | "pending"
    | "accepted"
    | "rejected"
    | "cancelled"
    | "published"
    | "verified"
    | "completed"
    | "disputed";
  published_url: string | null;
  return_page_url?: string | null;
  return_anchor_text?: string | null;
  return_published_url?: string | null;
  message: string | null;
  created_at: string;
  updated_at: string;
  requester: { email: string; display_name: string | null } | null;
  recipient: { email: string; display_name: string | null } | null;
  requester_site: { name: string; domain: string } | null;
  target_site: { name: string; domain: string } | null;
};

export type AdminRequestEvent = {
  id: string;
  request_id: string;
  from_status: string | null;
  to_status: string;
  actor_id: string | null;
  created_at: string;
};

export type AdminLink = {
  id: string;
  request_id: string;
  page_url: string;
  target_url: string;
  anchor_text: string;
  agreed_rel: "sponsored" | "nofollow";
  last_rel: string | null;
  is_live: boolean;
  last_checked_at: string | null;
  created_at: string;
  publisher: { name: string; domain: string } | null;
};

export type AdminArticle = {
  id: string;
  request_id: string;
  title: string;
  body: string;
  status: "draft" | "in_review" | "approved" | "published";
  updated_at: string;
  created_at: string;
  request: {
    anchor_text: string;
    requester_id: string;
    recipient_id: string;
  } | null;
};

export type AdminFlag = {
  id: string;
  user_id: string | null;
  website_id: string | null;
  kind: string;
  reason: string;
  status: string;
  review_note: string | null;
  created_at: string;
};

export type AdminAuditLog = {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
  actor: { email: string; display_name: string | null } | null;
};

export type AdminAnnouncement = {
  id: string;
  title: string;
  body: string;
  created_by: string | null;
  created_at: string;
};

export type AdminSiteSetting = {
  key: string;
  value: string;
  updated_at: string;
};

export type AdminEmailTemplate = {
  id: string;
  key: string;
  name: string;
  subject: string;
  body: string;
  updated_at: string;
};

export type AdminStats = {
  users: number;
  activeUsers: number;
  websites: number;
  pendingWebsites: number;
  approvedWebsites: number;
  requests: number;
  openRequests: number;
  liveLinks: number;
  lostLinks: number;
  openReports: number;
  disputedRequests: number;
  openFlags: number;
  pendingArticles: number;
};

export type AdminListFilters = {
  q: string;
  status: string;
  page: number;
};

export type AdminStaff = {
  id: string;
  email: string;
  display_name: string | null;
};
