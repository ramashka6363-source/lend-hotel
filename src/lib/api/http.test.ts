import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { jsonError, jsonSuccess, readJsonObject, validationErrorResponse } from "./http";

const jsonRequest = (body: string, contentType = "application/json"): Request =>
  new Request("http://localhost/api/bookings", {
    method: "POST",
    headers: { "content-type": contentType },
    body,
  });

describe("security headers on JSON responses", () => {
  it("sets no-store and nosniff on success and error responses", async () => {
    for (const response of [jsonSuccess({ ok: true }), jsonError(400, { code: "X", message: "y" })]) {
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    }
  });

  it("wraps validation errors in the { success, error } envelope", async () => {
    const response = validationErrorResponse({ guestName: "bad" });
    assert.equal(response.status, 400);
    const body = (await response.json()) as {
      success: boolean;
      error: { code: string; fields?: Record<string, string> };
    };
    assert.equal(body.success, false);
    assert.equal(body.error.code, "VALIDATION_ERROR");
    assert.equal(body.error.fields?.guestName, "bad");
  });
});

describe("readJsonObject", () => {
  it("parses a JSON object", async () => {
    const result = await readJsonObject(jsonRequest('{"roomId":"x"}'));
    assert.ok(result.ok);
    assert.deepEqual(result.value, { roomId: "x" });
  });

  it("rejects a non-JSON content type with 415", async () => {
    const result = await readJsonObject(jsonRequest("{}", "text/plain"));
    assert.ok(!result.ok);
    assert.equal(result.response.status, 415);
  });

  it("rejects an oversized body with 413", async () => {
    const result = await readJsonObject(jsonRequest(`{"a":"${"x".repeat(20_000)}"}`));
    assert.ok(!result.ok);
    assert.equal(result.response.status, 413);
  });

  it("rejects an empty body with 400", async () => {
    const result = await readJsonObject(jsonRequest("   "));
    assert.ok(!result.ok);
    assert.equal(result.response.status, 400);
  });

  it("rejects invalid JSON and JSON that is not an object", async () => {
    const invalid = await readJsonObject(jsonRequest("{not json}"));
    assert.ok(!invalid.ok);
    assert.equal(invalid.response.status, 400);

    const array = await readJsonObject(jsonRequest("[1,2,3]"));
    assert.ok(!array.ok);
    assert.equal(array.response.status, 400);

    const scalar = await readJsonObject(jsonRequest("42"));
    assert.ok(!scalar.ok);
    assert.equal(scalar.response.status, 400);
  });
});
