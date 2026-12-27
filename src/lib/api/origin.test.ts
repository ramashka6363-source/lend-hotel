import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { isSameOriginRequest } from "./origin";

const SAVED_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;
afterEach(() => {
  if (SAVED_SITE_URL === undefined) {
    delete process.env.NEXT_PUBLIC_SITE_URL;
  } else {
    process.env.NEXT_PUBLIC_SITE_URL = SAVED_SITE_URL;
  }
});

const request = (url: string, headers: Record<string, string>): Request =>
  new Request(url, { method: "POST", headers });

describe("isSameOriginRequest", () => {
  it("allows a request whose Origin matches the request URL", () => {
    assert.equal(
      isSameOriginRequest(request("https://hotel.example/api/bookings", { origin: "https://hotel.example" })),
      true,
    );
  });

  it("rejects a cross-origin Origin", () => {
    assert.equal(
      isSameOriginRequest(request("https://hotel.example/api/bookings", { origin: "https://evil.example" })),
      false,
    );
  });

  it("rejects cross-site fetch metadata regardless of Origin", () => {
    assert.equal(
      isSameOriginRequest(
        request("https://hotel.example/api/bookings", {
          origin: "https://hotel.example",
          "sec-fetch-site": "cross-site",
        }),
      ),
      false,
    );
  });

  it("trusts the forwarded host behind a proxy", () => {
    assert.equal(
      isSameOriginRequest(
        request("http://internal-upstream/api/bookings", {
          origin: "https://public.example",
          "x-forwarded-host": "public.example",
          "x-forwarded-proto": "https",
        }),
      ),
      true,
    );
  });

  it("falls back to Referer when Origin is absent", () => {
    assert.equal(
      isSameOriginRequest(
        request("https://hotel.example/api/bookings", { referer: "https://hotel.example/booking" }),
      ),
      true,
    );
    assert.equal(
      isSameOriginRequest(
        request("https://hotel.example/api/bookings", { referer: "https://evil.example/booking" }),
      ),
      false,
    );
  });

  it("allows non-browser clients without Origin/Referer", () => {
    assert.equal(isSameOriginRequest(request("https://hotel.example/api/bookings", {})), true);
  });

  it("accepts the origin from NEXT_PUBLIC_SITE_URL", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://hotel.example";
    assert.equal(
      isSameOriginRequest(
        request("http://internal/api/bookings", { origin: "https://hotel.example" }),
      ),
      true,
    );
  });
});
