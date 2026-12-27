import { adminServiceError } from "@/lib/admin/route-errors";
import { listAdminBookings } from "@/lib/admin/service";
import { getAdminSession, unauthorizedAdminResponse } from "@/lib/admin/session";
import type { AdminBookingsData } from "@/lib/admin/types";
import { parseAdminListFilters } from "@/lib/admin/validation";
import { jsonError, jsonSuccess } from "@/lib/api/http";
import {
  enforceRateLimit,
  rateLimitExceededResponse,
  withRateLimitHeaders,
  type RateLimitRule,
} from "@/lib/api/rate-limit";

const RATE_LIMIT: RateLimitRule = {
  scope: "admin-bookings",
  limit: 120,
  windowMs: 60_000,
  globalLimit: 600,
};

async function handleGet(request: Request): Promise<Response> {
  const session = await getAdminSession();
  if (!session) {
    return unauthorizedAdminResponse();
  }

  const filters = parseAdminListFilters(new URL(request.url).searchParams);
  if (!filters.ok) {
    return jsonError(400, {
      code: "VALIDATION_ERROR",
      message: "Проверьте параметры фильтра.",
      fields: filters.fields,
    });
  }

  try {
    const bookings = await listAdminBookings(filters.value);
    return jsonSuccess<AdminBookingsData>({ bookings });
  } catch (error) {
    return adminServiceError(error, "admin-bookings");
  }
}

export async function GET(request: Request): Promise<Response> {
  const rate = enforceRateLimit(request, RATE_LIMIT);
  if (!rate.allowed) {
    return rateLimitExceededResponse(rate);
  }

  const response = await handleGet(request);
  return withRateLimitHeaders(response, rate);
}
