import {
  enforceRateLimit,
  rateLimitExceededResponse,
  withRateLimitHeaders,
  type RateLimitRule,
} from "@/lib/api/rate-limit";
import { jsonSuccess, readJsonObject, validationErrorResponse } from "@/lib/api/http";
import { bookingServiceError } from "@/lib/booking/route-errors";
import { getStayAvailability } from "@/lib/booking/service";
import { parseAvailabilityRequest } from "@/lib/booking/validation";

const RATE_LIMIT: RateLimitRule = {
  scope: "availability",
  limit: 20,
  windowMs: 60_000,
  globalLimit: 180,
};

async function handlePost(request: Request): Promise<Response> {
  const body = await readJsonObject(request);
  if (!body.ok) {
    return body.response;
  }

  const parsed = parseAvailabilityRequest(body.value);
  if (!parsed.ok) {
    return validationErrorResponse(parsed.fields);
  }

  try {
    const data = await getStayAvailability(parsed.value);
    return jsonSuccess(data);
  } catch (error) {
    return bookingServiceError(error, "availability");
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
