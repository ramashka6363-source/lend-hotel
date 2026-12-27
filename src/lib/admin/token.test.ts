import assert from "node:assert/strict";
import { createHash, scryptSync } from "node:crypto";
import { describe, it } from "node:test";

import { parseAdminPasswordHash, type AdminAuthConfig } from "./config";
import { createAdminSessionToken, verifyAdminSessionToken } from "./token";

const SALT_HEX = "00112233445566778899aabbccddeeff";
const RAW_HASH = `scrypt:16384:8:1:${SALT_HEX}:${scryptSync(
  "session-test-password",
  Buffer.from(SALT_HEX, "hex"),
  64,
  { N: 16384, r: 8, p: 1 },
).toString("hex")}`;

const parsed = parseAdminPasswordHash(RAW_HASH);
assert.ok(parsed);

const fingerprint = (value: string): string =>
  createHash("sha256").update(value).digest("hex").slice(0, 32);

const config: AdminAuthConfig = {
  login: "admin@example.com",
  passwordHash: parsed,
  passwordHashRaw: RAW_HASH,
  sessionSecret: "s".repeat(48),
  subject: fingerprint("lend-hotel:admin:admin@example.com"),
  credentialTag: fingerprint(`lend-hotel:admin-credential:${RAW_HASH}`),
};

const NOW = Date.UTC(2026, 5, 1, 12, 0, 0);

describe("admin session token", () => {
  it("creates and verifies a token", () => {
    const { token, expiresAt } = createAdminSessionToken(config, NOW);
    const session = verifyAdminSessionToken(token, config, NOW);
    assert.ok(session);
    assert.equal(session.expiresAt.getTime(), expiresAt.getTime());
  });

  it("accepts a freshly issued token within the clock-skew window", () => {
    const { token } = createAdminSessionToken(config, NOW + 30_000);
    assert.ok(verifyAdminSessionToken(token, config, NOW));
  });

  it("rejects an expired token", () => {
    const { token } = createAdminSessionToken(config, NOW);
    assert.equal(verifyAdminSessionToken(token, config, NOW + 9 * 60 * 60 * 1000), null);
  });

  it("rejects a re-signed token issued too far in the future", () => {
    const { token } = createAdminSessionToken(config, NOW + 10 * 60 * 1000);
    assert.equal(verifyAdminSessionToken(token, config, NOW), null);
  });

  it("rejects malformed, tampered and differently-versioned tokens", () => {
    const { token } = createAdminSessionToken(config, NOW);
    const [version, payload, signature] = token.split(".");
    assert.equal(verifyAdminSessionToken("not-a-token", config, NOW), null);
    assert.equal(verifyAdminSessionToken(`${version}.${payload}.${"A".repeat(43)}`, config, NOW), null);
    assert.equal(verifyAdminSessionToken(`v2.${payload}.${signature}`, config, NOW), null);
    assert.equal(verifyAdminSessionToken(`${version}.${payload}.short`, config, NOW), null);
  });

  it("rejects a token signed with another secret", () => {
    const { token } = createAdminSessionToken({ ...config, sessionSecret: "x".repeat(48) }, NOW);
    assert.equal(verifyAdminSessionToken(token, config, NOW), null);
  });

  it("rejects a token bound to another credential or subject", () => {
    const { token } = createAdminSessionToken(config, NOW);
    assert.equal(
      verifyAdminSessionToken(token, { ...config, credentialTag: "f".repeat(32) }, NOW),
      null,
    );
    assert.equal(
      verifyAdminSessionToken(token, { ...config, subject: "e".repeat(32) }, NOW),
      null,
    );
  });
});
