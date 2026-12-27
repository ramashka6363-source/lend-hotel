import {
  enforceRateLimit,
  rateLimitExceededResponse,
  withRateLimitHeaders,
  type RateLimitRule,
} from "@/lib/api/rate-limit";
import {
  jsonError,
  jsonSuccess,
  readJsonObject,
  validationErrorResponse,
} from "@/lib/api/http";
import { bookingServiceError } from "@/lib/booking/route-errors";
import { createBooking } from "@/lib/booking/service";
import { parseBookingRequest } from "@/lib/booking/validation";

const RATE_LIMIT: RateLimitRule = {
  scope: "bookings",
  limit: 6,
  windowMs: 10 * 60_000,
  globalLimit: 60,
};

async function handlePost(request: Request): Promise<Response> {
  const body = await readJsonObject(request);
  if (!body.ok) {
    return body.response;
  }

  // Скрытое поле-приманка: человек его не видит и не заполняет.
  const honeypot = body.value.website;
  const honeypotFilled =
    typeof honeypot === "string"
      ? honeypot.trim() !== ""
      : honeypot !== undefined && honeypot !== null;

  if (honeypotFilled) {
    return jsonError(400, {
      code: "REQUEST_REJECTED",
      message: "Не удалось отправить форму. Проверьте данные и попробуйте ещё раз.",
    });
  }

  const parsed = parseBookingRequest(body.value);
  if (!parsed.ok) {
    return validationErrorResponse(parsed.fields);
  }

  try {
    const data = await createBooking(parsed.value);
    return jsonSuccess(data, 201);
  } catch (error) {
    return bookingServiceError(error, "booking");
  }
}

export async function POST(request: Request): Promise<Response> {
  const rate = enforceRateLimit(request, RATE_LIMIT);
  if (!rate.allowed) {
    return rateLimitExceededResponse(rate);
  }

  const response = await handlePost(request);
  return withRateLimitHeaders(response, rate);
}
