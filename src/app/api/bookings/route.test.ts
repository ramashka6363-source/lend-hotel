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
  return `203.0.113.${(ipCounter % 200) + 1}`;
};

const request = (body: unknown, headers: Record<string, string> = {}): Request =>
  new Request("http://localhost/api/bookings", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": nextIp(), ...headers },
    body: JSON.stringify(body),
  });

type BookingBody = {
  success: boolean;
  data?: { bookingId: string; status: string; totalPrice: number };
  error?: { code: string; fields?: Record<string, string> };
};

const readJson = async (response: Response): Promise<BookingBody> =>
  (await response.json()) as BookingBody;

const VALID_BOOKING = {
  roomId: "room-lake-house-1",
  checkIn: "2099-06-01",
  checkOut: "2099-06-04",
  guestCount: 2,
  guestName: "Иван Петров",
  guestPhone: "+7 900 000-00-00",
  guestEmail: "guest@example.com",
  consent: true,
};

function mockCreateBooking(): void {
  globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
    const envelope = JSON.parse(String(init?.body)) as { payload: string };
    const p = JSON.parse(envelope.payload) as Record<string, unknown>;
    return new Response(
      JSON.stringify({
        success: true,
        data: {
          booking: {
            bookingId: "B-TEST-1",
            createdAt: "2099-06-01T00:00:00.000Z",
            roomId: p.roomId,
            checkIn: p.checkIn,
            checkOut: p.checkOut,
            guestCount: p.guestCount,
            guestName: p.guestName,
            guestPhone: p.guestPhone,
            guestEmail: p.guestEmail,
            totalPrice: p.totalPrice,
            status: "confirmed",
            adminNote: "",
          },
        },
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

describe("POST /api/bookings", () => {
  it("creates a booking and returns 201 with the confirmation", async () => {
    mockCreateBooking();
    const response = await POST(request(VALID_BOOKING));
    const body = await readJson(response);

    assert.equal(response.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data?.bookingId, "B-TEST-1");
    assert.equal(body.data?.status, "confirmed");
    assert.equal(body.data?.totalPrice, 60000);
  });

  it("silently rejects a filled honeypot without calling the upstream", async () => {
    globalThis.fetch = (async () => {
      throw new Error("upstream must not be called for honeypot");
    }) as typeof fetch;

    const response = await POST(request({ ...VALID_BOOKING, website: "http://spam" }));
    const body = await readJson(response);

    assert.equal(response.status, 400);
    assert.equal(body.error?.code, "REQUEST_REJECTED");
  });

  it("requires consent", async () => {
    const response = await POST(request({ ...VALID_BOOKING, consent: false }));
    const body = await readJson(response);

    assert.equal(response.status, 400);
    assert.ok(body.error?.fields?.consent);
  });

  it("reports every invalid field at once", async () => {
    const response = await POST(
      request({ ...VALID_BOOKING, guestCount: 0, guestName: "", guestPhone: "x", guestEmail: "bad", consent: false }),
    );
    const body = await readJson(response);

    assert.equal(response.status, 400);
    assert.deepEqual(Object.keys(body.error?.fields ?? {}).sort(), [
      "consent",
      "guestCount",
      "guestEmail",
      "guestName",
      "guestPhone",
    ]);
  });
});
