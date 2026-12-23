export type MarketplaceWebsite = {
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
  accepts_guest_posts: boolean;
  accepts_link_inserts: boolean;
  preferred_rel: "sponsored" | "nofollow" | "either";
  publisher_guidelines: string | null;
  image_url: string | null;
  verified_at: string | null;
  created_at: string;
  categories: { name: string; slug: string } | null;
};

export type MarketplaceSort =
  | "newest"
  | "traffic"
  | "rating"
  | "name";

export type MarketplaceFilters = {
  q: string;
  category: string;
  language: string;
  country: string;
  minTraffic: string;
  minRating: string;
  placement: string;
  preferredRel: string;
  hideOwn: boolean;
  sort: MarketplaceSort;
  page: number;
};
