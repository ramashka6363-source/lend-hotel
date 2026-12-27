import assert from "node:assert/strict";
import { scryptSync } from "node:crypto";
import { afterEach, describe, it } from "node:test";

import {
  parseAdminPasswordHash,
  readAdminAuthConfig,
  verifyAdminCredentials,
  verifyAdminPassword,
} from "./config";

const ENV_KEYS = ["ADMIN_LOGIN", "ADMIN_PASSWORD_HASH", "SESSION_SECRET"] as const;
const savedEnv: Record<string, string | undefined> = {};
for (const key of ENV_KEYS) {
  savedEnv[key] = process.env[key];
}

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = savedEnv[key];
    }
  }
});

const PASSWORD = "correct horse battery staple";
const SALT_HEX = "00112233445566778899aabbccddeeff";
const VALID_HASH = `scrypt:16384:8:1:${SALT_HEX}:${scryptSync(
  PASSWORD,
  Buffer.from(SALT_HEX, "hex"),
  64,
  { N: 16384, r: 8, p: 1 },
).toString("hex")}`;

describe("parseAdminPasswordHash", () => {
  it("parses a well-formed scrypt hash", () => {
    const parsed = parseAdminPasswordHash(VALID_HASH);
    assert.ok(parsed);
    assert.equal(parsed.N, 16384);
    assert.equal(parsed.r, 8);
    assert.equal(parsed.p, 1);
  });

  it("rejects malformed hashes and unsafe parameters", () => {
    const cases = [
      "",
      "scrypt:16384:8:1:abcd",
      `bcrypt:16384:8:1:${SALT_HEX}:${"ab".repeat(64)}`,
      `scrypt:1000:8:1:${SALT_HEX}:${"ab".repeat(64)}`,
      `scrypt:65536:8:1:${SALT_HEX}:${"ab".repeat(64)}`,
      `scrypt:16384:9:1:${SALT_HEX}:${"ab".repeat(64)}`,
      `scrypt:16384:8:1:zzzz:${"ab".repeat(64)}`,
      `scrypt:16384:8:1:${SALT_HEX}:abc`,
    ];
    for (const value of cases) {
      assert.equal(parseAdminPasswordHash(value), null, `value: ${value}`);
    }
  });
});

describe("verifyAdminPassword", () => {
  const parsed = parseAdminPasswordHash(VALID_HASH);
  assert.ok(parsed);

  it("accepts the correct password and rejects others", () => {
    assert.equal(verifyAdminPassword(PASSWORD, parsed), true);
    assert.equal(verifyAdminPassword(`${PASSWORD}x`, parsed), false);
    assert.equal(verifyAdminPassword("", parsed), false);
    assert.equal(verifyAdminPassword("x".repeat(300), parsed), false);
  });
});

describe("readAdminAuthConfig", () => {
  it("returns null when values are placeholders", () => {
    process.env.ADMIN_LOGIN = "admin@example.com";
    process.env.ADMIN_PASSWORD_HASH = "replace-with-password-hash";
    process.env.SESSION_SECRET = "replace-with-long-random-secret";
    assert.equal(readAdminAuthConfig(), null);
  });

  it("returns null when the session secret is too short", () => {
    process.env.ADMIN_LOGIN = "admin@example.com";
    process.env.ADMIN_PASSWORD_HASH = VALID_HASH;
    process.env.SESSION_SECRET = "too-short";
    assert.equal(readAdminAuthConfig(), null);
  });

  it("builds a config, normalizes the login and verifies credentials", () => {
    process.env.ADMIN_LOGIN = "  Admin@Example.com ";
    process.env.ADMIN_PASSWORD_HASH = VALID_HASH;
    process.env.SESSION_SECRET = "s".repeat(48);

    const config = readAdminAuthConfig();
    assert.ok(config);
    assert.equal(config.login, "admin@example.com");
    assert.equal(config.passwordHashRaw, VALID_HASH);

    assert.equal(
      verifyAdminCredentials({ login: "ADMIN@example.com", password: PASSWORD }, config),
      true,
    );
    assert.equal(
      verifyAdminCredentials({ login: "admin@example.com", password: "wrong" }, config),
      false,
    );
  });
});
