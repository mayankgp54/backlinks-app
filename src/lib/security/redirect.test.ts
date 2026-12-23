import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { safeInternalPath } from "./redirect";

describe("safeInternalPath", () => {
  it("keeps same-origin paths", () => {
    assert.equal(safeInternalPath("/dashboard"), "/dashboard");
    assert.equal(safeInternalPath("/reset-password"), "/reset-password");
  });

  it("rejects external and protocol-relative redirects", () => {
    assert.equal(safeInternalPath("https://evil.example"), "/dashboard");
    assert.equal(safeInternalPath("//evil.example"), "/dashboard");
    assert.equal(safeInternalPath("/\\evil.example"), "/dashboard");
    assert.equal(safeInternalPath(null), "/dashboard");
  });
});
