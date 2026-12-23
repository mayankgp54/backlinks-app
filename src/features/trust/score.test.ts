import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { scoreTrust } from "./score";

describe("scoreTrust", () => {
  it("awards a verified account when published rules are met", () => {
    const result = scoreTrust({
      user_id: "user-1",
      verified_websites: 1,
      approved_websites: 1,
      completed_requests: 4,
      closed_requests: 4,
      review_avg: 5,
      review_count: 3,
      avg_response_hours: 6,
      open_reports: 0,
      upheld_reports: 0,
      open_flags: 0,
      account_status: "active",
    });
    assert.ok(result.score >= 80);
    assert.equal(result.verifiedAccount, true);
  });

  it("does not verify an account with an open quality flag", () => {
    const result = scoreTrust({
      user_id: "user-2",
      verified_websites: 1,
      approved_websites: 1,
      completed_requests: 2,
      closed_requests: 2,
      review_avg: 4,
      review_count: 2,
      avg_response_hours: 10,
      open_reports: 0,
      upheld_reports: 0,
      open_flags: 1,
      account_status: "active",
    });
    assert.equal(result.verifiedAccount, false);
  });
});
