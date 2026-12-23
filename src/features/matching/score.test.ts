import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { scoreMatch, websiteMatchesFilters } from "./score";

describe("scoreMatch", () => {
  it("scores shared language, country, and niche", () => {
    const result = scoreMatch(
      {
        niche: "seo tools",
        language: "en",
        country: "US",
        category_id: "cat-1",
        monthly_traffic: 2000,
        domain_rating: 40,
        metrics_source: "self_reported",
      },
      {
        niche: "seo software",
        language: "en",
        country: "US",
        category_id: "cat-1",
        monthly_traffic: 5000,
        domain_rating: 45,
        metrics_source: "self_reported",
        verified_at: "2026-01-01",
      },
    );
    assert.ok(result.score >= 70);
    assert.ok(result.reasons.some((reason) => reason.includes("language")));
  });
});

describe("websiteMatchesFilters", () => {
  it("matches a saved search by niche text", () => {
    assert.equal(
      websiteMatchesFilters(
        {
          name: "Alpha",
          domain: "alpha.test",
          niche: "gardening",
          description: "Organic soil tips",
          category_id: null,
          language: "en",
          country: "US",
          monthly_traffic: 100,
          domain_rating: 10,
        },
        { q: "garden" },
      ),
      true,
    );
  });
});
