import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isPrivateIp } from "./ip";

describe("isPrivateIp", () => {
  it("blocks loopback, private, and link-local addresses", () => {
    assert.equal(isPrivateIp("127.0.0.1"), true);
    assert.equal(isPrivateIp("10.0.0.8"), true);
    assert.equal(isPrivateIp("192.168.1.20"), true);
    assert.equal(isPrivateIp("172.16.4.1"), true);
    assert.equal(isPrivateIp("169.254.1.1"), true);
    assert.equal(isPrivateIp("::1"), true);
  });

  it("allows public addresses", () => {
    assert.equal(isPrivateIp("8.8.8.8"), false);
    assert.equal(isPrivateIp("1.1.1.1"), false);
  });

  it("treats invalid values as unsafe", () => {
    assert.equal(isPrivateIp("not-an-ip"), true);
  });
});
