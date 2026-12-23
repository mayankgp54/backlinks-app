import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { chatHref, parseChatFilters } from "./params";

describe("parseChatFilters", () => {
  it("falls back to all conversations", () => {
    const filters = parseChatFilters({ filter: "unknown", q: "  seo  " });
    assert.equal(filters.filter, "all");
    assert.equal(filters.q, "seo");
  });
});

describe("chatHref", () => {
  it("keeps unread and search in the query string", () => {
    assert.equal(
      chatHref({ q: "alex", filter: "unread" }),
      "/chat?q=alex&filter=unread",
    );
  });
});
