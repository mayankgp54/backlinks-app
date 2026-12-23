export type WebsiteStatus = "unverified" | "pending" | "approved" | "rejected";
export type VerificationMethod = "meta" | "dns";

export type Website = {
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
  verification_method: VerificationMethod | null;
  verification_token: string;
  verified_at: string | null;
  status: WebsiteStatus;
  rejection_reason: string | null;
  accepts_guest_posts: boolean;
  accepts_link_inserts: boolean;
  preferred_rel: "sponsored" | "nofollow" | "either";
  publisher_guidelines: string | null;
  image_url: string | null;
  created_at: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
};
