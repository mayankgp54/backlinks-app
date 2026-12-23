import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { inspectPublishedHtml } from "./inspect";

const pageUrl = "https://publisher.example/post";

describe("inspectPublishedHtml", () => {
  it("accepts a matching sponsored link", () => {
    const result = inspectPublishedHtml({
      html: `<p>Read <a href="https://requester.example/guide" rel="sponsored noopener">SEO guide</a></p>`,
      pageUrl,
      targetDomain: "requester.example",
      anchorText: "SEO guide",
      agreedRel: "sponsored",
    });

    assert.equal(result.found, true);
    assert.equal(result.error, null);
  });

  it("rejects a missing agreed rel value", () => {
    const result = inspectPublishedHtml({
      html: `<a href="https://www.requester.example/guide" rel="nofollow">SEO guide</a>`,
      pageUrl,
      targetDomain: "requester.example",
      anchorText: "SEO guide",
      agreedRel: "sponsored",
    });

    assert.equal(result.found, false);
    assert.match(result.error ?? "", /sponsored/);
  });

  it("rejects a missing target link", () => {
    const result = inspectPublishedHtml({
      html: `<a href="https://other.example">SEO guide</a>`,
      pageUrl,
      targetDomain: "requester.example",
      anchorText: "SEO guide",
      agreedRel: "nofollow",
    });

    assert.equal(result.found, false);
  });
});
