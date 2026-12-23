import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseMarketplaceFilters, sanitizeSearch } from "./params";

describe("sanitizeSearch", () => {
  it("strips filter punctuation", () => {
    assert.equal(sanitizeSearch("seo%,(tools)"), "seo tools");
  });
});

describe("parseMarketplaceFilters", () => {
  it("falls back to the first page and newest sort", () => {
    const filters = parseMarketplaceFilters({ page: "0", sort: "unknown" });
    assert.equal(filters.page, 1);
    assert.equal(filters.sort, "newest");
  });
});
