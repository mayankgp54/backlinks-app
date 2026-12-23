export type MatchSite = {
  niche: string | null;
  language: string;
  country: string;
  category_id: string | null;
  monthly_traffic: number | null;
  domain_rating: number | null;
  metrics_source: "self_reported" | "api";
  verified_at?: string | null;
};

export type MatchResult = {
  score: number;
  reasons: string[];
};

function tokens(value: string | null) {
  return (value ?? "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((part) => part.length > 2);
}

export function scoreMatch(own: MatchSite | null, partner: MatchSite): MatchResult {
  const reasons: string[] = [];
  let score = 0;

  if (own?.category_id && partner.category_id && own.category_id === partner.category_id) {
    score += 20;
    reasons.push("Same category");
  }

  const ownTokens = tokens(own?.niche ?? null);
  const partnerTokens = tokens(partner.niche);
  const shared = ownTokens.filter((token) => partnerTokens.includes(token));
  if (shared.length > 0) {
    score += 25;
    reasons.push(`Shared niche terms: ${shared.slice(0, 3).join(", ")}`);
  } else if (own?.niche && partner.niche && own.niche.toLowerCase() === partner.niche.toLowerCase()) {
    score += 25;
    reasons.push("Same niche");
  }

  if (own?.language && own.language === partner.language) {
    score += 20;
    reasons.push("Same language");
  }

  if (own?.country && own.country === partner.country) {
    score += 15;
    reasons.push("Same country audience");
  }

  if (partner.verified_at) {
    score += 8;
    reasons.push("Ownership verified");
  }

  const quality =
    (partner.domain_rating ?? 0) >= 30 || (partner.monthly_traffic ?? 0) >= 1000;
  if (quality) {
    score += 12;
    reasons.push(
      partner.metrics_source === "api"
        ? "Quality metrics from a data provider"
        : "Self-reported traffic or domain rating meets the quality bar",
    );
  }

  if (!own) {
    reasons.push("Add an approved website to score matches against your niche and audience");
  }

  return { score: Math.min(100, score), reasons };
}

export function websiteMatchesFilters(
  website: {
    name: string;
    domain: string;
    niche: string | null;
    description: string | null;
    category_id: string | null;
    language: string;
    country: string;
    monthly_traffic: number | null;
    domain_rating: number | null;
  },
  filters: Record<string, unknown>,
) {
  const q = String(filters.q ?? "").toLowerCase();
  if (q) {
    const haystack = `${website.name} ${website.domain} ${website.niche ?? ""} ${website.description ?? ""}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  if (filters.category && website.category_id !== filters.category) return false;
  if (filters.language && website.language !== filters.language) return false;
  if (filters.country && website.country !== filters.country) return false;
  const minTraffic = Number(filters.minTraffic);
  if (filters.minTraffic && (website.monthly_traffic ?? 0) < minTraffic) return false;
  const minRating = Number(filters.minRating);
  if (filters.minRating && (website.domain_rating ?? 0) < minRating) return false;
  return true;
}
