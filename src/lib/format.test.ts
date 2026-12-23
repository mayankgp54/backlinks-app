import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { formatUtc, slugify } from "./format";

describe("slugify", () => {
  it("creates a lowercase hyphenated slug", () => {
    assert.equal(slugify("Guest Posts"), "guest-posts");
  });
});

describe("formatUtc", () => {
  it("formats an ISO timestamp", () => {
    assert.equal(formatUtc("2026-12-23T08:15:00.000Z"), "2026-12-23 08:15 UTC");
  });
});
