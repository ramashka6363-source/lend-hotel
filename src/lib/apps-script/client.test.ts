import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { afterEach, describe, it } from "node:test";

import { AppsScriptError, callAppsScript, requestAvailability } from "./client";

const ENV_KEYS = ["APPS_SCRIPT_URL", "APPS_SCRIPT_SIGNING_SECRET"] as const;
const savedEnv: Record<string, string | undefined> = {};
for (const key of ENV_KEYS) {
  savedEnv[key] = process.env[key];
}

const originalFetch = globalThis.fetch;

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = savedEnv[key];
    }
  }
  globalThis.fetch = originalFetch;
});

const VALID_URL = "https://script.google.com/macros/s/ABC123/exec";
const SECRET = "0123456789abcdef0123456789abcdef";

function configure(url = VALID_URL, secret = SECRET): void {
  process.env.APPS_SCRIPT_URL = url;
  process.env.APPS_SCRIPT_SIGNING_SECRET = secret;
}

type Envelope = {
  version: number;
  action: string;
  timestamp: number;
  nonce: string;
  payload: string;
  signature: string;
};

function isAppsScriptError(code: string) {
  return (error: unknown): boolean =>
    error instanceof AppsScriptError && error.code === code;
}

function captureFetch(responseBody: unknown, status = 200): () => Envelope {
  let captured: Envelope | null = null;
  globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
    captured = JSON.parse(String(init?.body)) as Envelope;
    return new Response(JSON.stringify(responseBody), {
      status,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;

  return () => {
    assert.ok(captured, "fetch was not called");
    return captured;
  };
}

describe("callAppsScript request signing", () => {
  it("signs the canonical string with HMAC-SHA256", async () => {
    configure();
    const read = captureFetch({ success: true, data: { available: true } });

    await callAppsScript("checkAvailability", {
      roomId: "lake-house-1",
      checkIn: "2099-06-01",
      checkOut: "2099-06-04",
    });

    const envelope = read();
    const canonical = [
      "1",
      envelope.action,
      String(envelope.timestamp),
      envelope.nonce,
      envelope.payload,
    ].join("\n");
    const expected = createHmac("sha256", SECRET).update(canonical).digest("hex");

    assert.equal(envelope.version, 1);
    assert.equal(envelope.action, "checkAvailability");
    assert.equal(envelope.nonce.length, 32);
    assert.equal(envelope.signature, expected);
  });

  it("escapes non-ASCII characters so Node and Apps Script agree on the HMAC", async () => {
    configure();
    const read = captureFetch({ success: true, data: { booking: null } });

    await callAppsScript("createBooking", {
      roomId: "lake-house-1",
      checkIn: "2099-06-01",
      checkOut: "2099-06-04",
      guestCount: 2,
      guestName: "Иван Петров",
      guestPhone: "+7 900 000-00-00",
      guestEmail: "guest@example.com",
      totalPrice: 40000,
    });

    const { payload } = read();
    assert.ok(!/[\u0080-\uFFFF]/.test(payload), "payload must be ASCII-only before signing");
    assert.match(payload, /\\u0[0-9a-f]{3}/i);
    assert.equal((JSON.parse(payload) as { guestName: string }).guestName, "Иван Петров");
  });
});

describe("callAppsScript configuration", () => {
  it("fails when the service is not configured", async () => {
    delete process.env.APPS_SCRIPT_URL;
    delete process.env.APPS_SCRIPT_SIGNING_SECRET;
    await assert.rejects(
      () => callAppsScript("checkAvailability", { roomId: "x", checkIn: "2099-06-01", checkOut: "2099-06-02" }),
      isAppsScriptError("SERVICE_NOT_CONFIGURED"),
    );
  });

  it("rejects a placeholder secret", async () => {
    configure(VALID_URL, "replace-with-long-random-secret");
    await assert.rejects(
      () => callAppsScript("getBooking", { bookingId: "x" }),
      isAppsScriptError("SERVICE_NOT_CONFIGURED"),
    );
  });

  it("rejects a non-Google URL", async () => {
    configure("https://evil.example/exec");
    await assert.rejects(
      () => callAppsScript("getBooking", { bookingId: "x" }),
      isAppsScriptError("SERVICE_NOT_CONFIGURED"),
    );
  });
});

describe("Apps Script response handling", () => {
  it("surfaces the upstream error code when success is false", async () => {
    configure();
    captureFetch({ success: false, error: { code: "DATES_UNAVAILABLE", message: "занято" } });
    await assert.rejects(
      () =>
        callAppsScript("createBooking", {
          roomId: "x",
          checkIn: "2099-06-01",
          checkOut: "2099-06-02",
          guestCount: 1,
          guestName: "A",
          guestPhone: "+79000000000",
          guestEmail: "a@b.com",
          totalPrice: 1,
        }),
      isAppsScriptError("DATES_UNAVAILABLE"),
    );
  });

  it("rejects a malformed upstream response", async () => {
    configure();
    captureFetch({ hello: "world" });
    await assert.rejects(
      () => callAppsScript("getBooking", { bookingId: "x" }),
      isAppsScriptError("UPSTREAM_INVALID_RESPONSE"),
    );
  });

  it("rejects an HTTP error status", async () => {
    configure();
    captureFetch({ success: true, data: {} }, 500);
    await assert.rejects(
      () => callAppsScript("getBooking", { bookingId: "x" }),
      isAppsScriptError("UPSTREAM_HTTP_ERROR"),
    );
  });

  it("rejects availability data that does not echo the request", async () => {
    configure();
    captureFetch({
      success: true,
      data: { available: true, roomId: "other", checkIn: "2099-06-01", checkOut: "2099-06-02" },
    });
    await assert.rejects(
      () => requestAvailability({ roomId: "lake-house-1", checkIn: "2099-06-01", checkOut: "2099-06-02" }),
      isAppsScriptError("UPSTREAM_INVALID_RESPONSE"),
    );
  });
});
