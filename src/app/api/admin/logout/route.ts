import {
  buildClearedAdminSessionCookie,
  getAdminSession,
  unauthorizedAdminResponse,
} from "@/lib/admin/session";
import type { AdminLogoutData } from "@/lib/admin/types";
import { jsonSuccess } from "@/lib/api/http";
import { forbiddenOriginResponse, isSameOriginRequest } from "@/lib/api/origin";
import {
  enforceRateLimit,
  rateLimitExceededResponse,
  withRateLimitHeaders,
  type RateLimitRule,
} from "@/lib/api/rate-limit";

const RATE_LIMIT: RateLimitRule = {
  scope: "admin-logout",
  limit: 30,
  windowMs: 10 * 60_000,
  globalLimit: 120,
};

async function handlePost(request: Request): Promise<Response> {
  if (!isSameOriginRequest(request)) {
    return forbiddenOriginResponse();
  }

  const clearedCookie = buildClearedAdminSessionCookie();
  const session = await getAdminSession();
  if (!session) {
    const response = unauthorizedAdminResponse();
    response.headers.set("Set-Cookie", clearedCookie);
    return response;
  }

  return jsonSuccess<AdminLogoutData>(
    { loggedOut: true },
    200,
    { "Set-Cookie": clearedCookie },
  );
}

export async function POST(request: Request): Promise<Response> {
  const rate = enforceRateLimit(request, RATE_LIMIT);
  if (!rate.allowed) {
    return rateLimitExceededResponse(rate);
  }

  const response = await handlePost(request);
  return withRateLimitHeaders(response, rate);
}
