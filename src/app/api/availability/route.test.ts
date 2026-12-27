import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";

import { POST } from "./route";

const ENV_KEYS = ["APPS_SCRIPT_URL", "APPS_SCRIPT_SIGNING_SECRET"] as const;
const savedEnv: Record<string, string | undefined> = {};
for (const key of ENV_KEYS) {
  savedEnv[key] = process.env[key];
}

const originalFetch = globalThis.fetch;

const VALID_URL = "https://script.google.com/macros/s/ABC123/exec";
const SECRET = "0123456789abcdef0123456789abcdef";

let ipCounter = 0;
const nextIp = (): string => {
  ipCounter += 1;
  return `198.51.100.${(ipCounter % 200) + 1}`;
};

const request = (body: unknown, headers: Record<string, string> = {}): Request =>
  new Request("http://localhost/api/availability", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": nextIp(), ...headers },
    body: JSON.stringify(body),
  });

type AvailabilityBody = {
  success: boolean;
  data?: { roomId: string; nights: number; totalPrice: number; available: boolean };
  error?: { code: string; fields?: Record<string, string> };
};

const readJson = async (response: Response): Promise<AvailabilityBody> =>
  (await response.json()) as AvailabilityBody;

const VALID_STAY = { roomId: "room-lake-house-1", checkIn: "2099-06-01", checkOut: "2099-06-04" };

function mockAppsScriptSuccess(available = true): void {
  globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
    const envelope = JSON.parse(String(init?.body)) as { payload: string };
    const payload = JSON.parse(envelope.payload) as { roomId: string; checkIn: string; checkOut: string };
    return new Response(
      JSON.stringify({
        success: true,
        data: { available, roomId: payload.roomId, checkIn: payload.checkIn, checkOut: payload.checkOut },
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  }) as typeof fetch;
}

beforeEach(() => {
  process.env.APPS_SCRIPT_URL = VALID_URL;
  process.env.APPS_SCRIPT_SIGNING_SECRET = SECRET;
});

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

describe("POST /api/availability", () => {
  it("returns a quote computed from the catalog", async () => {
    mockAppsScriptSuccess(true);
    const response = await POST(request(VALID_STAY));
    const body = await readJson(response);

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(body.success, true);
    assert.equal(body.data?.nights, 3);
    assert.equal(body.data?.totalPrice, 60000);
    assert.equal(body.data?.available, true);
  });

  it("returns 400 with a field error for an unknown room", async () => {
    const response = await POST(request({ ...VALID_STAY, roomId: "nope" }));
    const body = await readJson(response);

    assert.equal(response.status, 400);
    assert.equal(body.error?.code, "VALIDATION_ERROR");
    assert.ok(body.error?.fields?.roomId);
  });

  it("returns 415 for a non-JSON content type", async () => {
    const response = await POST(request({}, { "content-type": "text/plain" }));
    assert.equal(response.status, 415);
  });

  it("maps an upstream DATES_UNAVAILABLE to 409", async () => {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ success: false, error: { code: "DATES_UNAVAILABLE", message: "занято" } }),
        { status: 200, headers: { "content-type": "application/json" } },
      )) as typeof fetch;

    const response = await POST(request(VALID_STAY));
    const body = await readJson(response);

    assert.equal(response.status, 409);
    assert.equal(body.error?.code, "DATES_UNAVAILABLE");
  });

  it("fails closed when the service is not configured (no upstream call)", async () => {
    delete process.env.APPS_SCRIPT_SIGNING_SECRET;
    globalThis.fetch = (async () => {
      throw new Error("upstream must not be called");
    }) as typeof fetch;

    const response = await POST(request(VALID_STAY));
    const body = await readJson(response);

    assert.equal(response.status, 503);
    assert.equal(body.error?.code, "SERVICE_UNAVAILABLE");
  });
});
