import { adminServiceError } from "@/lib/admin/route-errors";
import { cancelAdminBooking } from "@/lib/admin/service";
import { getAdminSession, unauthorizedAdminResponse } from "@/lib/admin/session";
import type { AdminCancelBookingData } from "@/lib/admin/types";
import { parseAdminCancelInput } from "@/lib/admin/validation";
import { jsonError, jsonSuccess, readJsonObject } from "@/lib/api/http";
import { forbiddenOriginResponse, isSameOriginRequest } from "@/lib/api/origin";
import {
  enforceRateLimit,
  rateLimitExceededResponse,
  withRateLimitHeaders,
  type RateLimitRule,
} from "@/lib/api/rate-limit";

const RATE_LIMIT: RateLimitRule = {
  scope: "admin-cancel",
  limit: 30,
  windowMs: 10 * 60_000,
  globalLimit: 120,
};

async function handlePost(request: Request): Promise<Response> {
  if (!isSameOriginRequest(request)) {
    return forbiddenOriginResponse();
  }

  const session = await getAdminSession();
  if (!session) {
    return unauthorizedAdminResponse();
  }

  const body = await readJsonObject(request);
  if (!body.ok) {
    return body.response;
  }

  const parsed = parseAdminCancelInput(body.value);
  if (!parsed.ok) {
    return jsonError(400, {
      code: "VALIDATION_ERROR",
      message: "Проверьте данные отмены брони.",
      fields: parsed.fields,
    });
  }

  try {
    const booking = await cancelAdminBooking(parsed.value);
    return jsonSuccess<AdminCancelBookingData>({ booking });
  } catch (error) {
    return adminServiceError(error, "admin-cancel");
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
