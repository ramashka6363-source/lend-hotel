import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { rooms } from "@/data/rooms";

import { parseAvailabilityRequest, parseBookingRequest } from "./validation";

const room = rooms[0];
// Даты в далёком будущем, чтобы «прошлое» не влияло на результат.
const stay = { checkIn: "2099-06-01", checkOut: "2099-06-04" };

const validGuest = {
  guestCount: 2,
  guestName: "Иван Петров",
  guestPhone: "+7 900 000-00-00",
  guestEmail: "guest@example.com",
  consent: true,
};

describe("parseAvailabilityRequest", () => {
  it("computes nights and total price from the catalog, ignoring client input", () => {
    const result = parseAvailabilityRequest({
      roomId: room.id,
      ...stay,
      totalPrice: 1,
      pricePerNight: 1,
    });
    assert.ok(result.ok);
    assert.equal(result.value.nights, 3);
    assert.equal(result.value.pricePerNight, room.pricePerNight);
    assert.equal(result.value.totalPrice, room.pricePerNight * 3);
  });

  it("rejects an unknown room", () => {
    const result = parseAvailabilityRequest({ roomId: "no-such-room", ...stay });
    assert.ok(!result.ok);
    assert.ok(result.fields.roomId);
  });

  it("rejects a past check-in", () => {
    const result = parseAvailabilityRequest({
      roomId: room.id,
      checkIn: "2000-01-01",
      checkOut: "2000-01-05",
    });
    assert.ok(!result.ok);
    assert.ok(result.fields.checkIn);
  });

  it("rejects a non-object body", () => {
    const result = parseAvailabilityRequest(null);
    assert.ok(!result.ok);
    assert.ok(result.fields.form);
  });
});

describe("parseBookingRequest", () => {
  it("accepts a complete request and normalizes guest contacts", () => {
    const result = parseBookingRequest({
      roomId: room.id,
      ...stay,
      ...validGuest,
      guestName: "  Иван   Петров ",
      guestEmail: " Guest@Example.com ",
    });
    assert.ok(result.ok);
    assert.equal(result.value.guestName, "Иван Петров");
    assert.equal(result.value.guestEmail, "guest@example.com");
    assert.equal(result.value.totalPrice, room.pricePerNight * 3);
  });

  it("requires explicit consent", () => {
    const result = parseBookingRequest({
      roomId: room.id,
      ...stay,
      ...validGuest,
      consent: false,
    });
    assert.ok(!result.ok);
    assert.ok(result.fields.consent);
  });

  it("checks the guest count against the room capacity", () => {
    const result = parseBookingRequest({
      roomId: room.id,
      ...stay,
      ...validGuest,
      guestCount: room.capacity + 1,
    });
    assert.ok(!result.ok);
    assert.ok(result.fields.guestCount);
  });

  it("reports every invalid field at once instead of throwing", () => {
    const result = parseBookingRequest({
      roomId: room.id,
      ...stay,
      guestCount: 0,
      guestName: "",
      guestPhone: "x",
      guestEmail: "bad",
      consent: false,
    });
    assert.ok(!result.ok);
    assert.deepEqual(Object.keys(result.fields).sort(), [
      "consent",
      "guestCount",
      "guestEmail",
      "guestName",
      "guestPhone",
    ]);
  });
});
