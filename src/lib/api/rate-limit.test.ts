import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { enforceRateLimit } from "./rate-limit";

const request = (ip: string): Request =>
  new Request("http://localhost/api/availability", {
    headers: { "x-forwarded-for": ip },
  });

describe("enforceRateLimit", () => {
  it("blocks requests over the per-client limit and reports Retry-After", () => {
    const rule = { scope: "unit-per-client", limit: 2, windowMs: 60_000, globalLimit: 100 };
    assert.equal(enforceRateLimit(request("10.0.0.1"), rule).allowed, true);
    assert.equal(enforceRateLimit(request("10.0.0.1"), rule).allowed, true);

    const blocked = enforceRateLimit(request("10.0.0.1"), rule);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds >= 1);
    assert.equal(blocked.remaining, 0);
  });

  it("tracks distinct clients independently", () => {
    const rule = { scope: "unit-per-ip", limit: 1, windowMs: 60_000, globalLimit: 100 };
    assert.equal(enforceRateLimit(request("10.0.0.2"), rule).allowed, true);
    assert.equal(enforceRateLimit(request("10.0.0.3"), rule).allowed, true);
    assert.equal(enforceRateLimit(request("10.0.0.2"), rule).allowed, false);
  });

  it("enforces the global safeguard across clients", () => {
    const rule = { scope: "unit-global", limit: 100, windowMs: 60_000, globalLimit: 1 };
    assert.equal(enforceRateLimit(request("10.0.0.4"), rule).allowed, true);
    assert.equal(enforceRateLimit(request("10.0.0.5"), rule).allowed, false);
  });

  it("keeps separate scopes isolated", () => {
    const a = { scope: "unit-scope-a", limit: 1, windowMs: 60_000, globalLimit: 100 };
    const b = { scope: "unit-scope-b", limit: 1, windowMs: 60_000, globalLimit: 100 };
    assert.equal(enforceRateLimit(request("10.0.0.6"), a).allowed, true);
    assert.equal(enforceRateLimit(request("10.0.0.6"), b).allowed, true);
  });

  it("uses a salted fingerprint of the forwarded IP", () => {
    // Один и тот же IP из x-forwarded-for, но разные первые адреса в списке прокси.
    const rule = { scope: "unit-chain", limit: 1, windowMs: 60_000, globalLimit: 100 };
    const first = new Request("http://localhost/api", {
      headers: { "x-forwarded-for": "203.0.113.7, 10.1.1.1" },
    });
    const sameClient = new Request("http://localhost/api", {
      headers: { "x-forwarded-for": "203.0.113.7, 10.9.9.9" },
    });
    assert.equal(enforceRateLimit(first, rule).allowed, true);
    assert.equal(enforceRateLimit(sameClient, rule).allowed, false);
  });
});
