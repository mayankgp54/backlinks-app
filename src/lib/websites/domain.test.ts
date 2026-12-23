import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { normalizeDomain, normalizeWebsiteUrl } from "./domain";

describe("normalizeWebsiteUrl", () => {
  it("strips www and trailing slashes", () => {
    const result = normalizeWebsiteUrl("https://www.Example.com/blog/");
    assert.equal(result.domain, "example.com");
    assert.equal(result.url, "https://example.com/blog");
  });

  it("adds https when the protocol is missing", () => {
    const result = normalizeWebsiteUrl("rankify.in");
    assert.equal(result.domain, "rankify.in");
    assert.equal(result.url, "https://rankify.in");
  });
});

describe("normalizeDomain", () => {
  it("lowercases and removes a trailing dot", () => {
    assert.equal(normalizeDomain("WWW.Example.COM."), "example.com");
  });
});
