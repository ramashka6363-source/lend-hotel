import { readAdminAuthConfig, verifyAdminCredentials } from "@/lib/admin/config";
import { issueAdminSession } from "@/lib/admin/session";
import type { AdminLoginData } from "@/lib/admin/types";
import { parseAdminLoginInput } from "@/lib/admin/validation";
import {
  jsonError,
  jsonSuccess,
  readJsonObject,
} from "@/lib/api/http";
import { forbiddenOriginResponse, isSameOriginRequest } from "@/lib/api/origin";
import {
  enforceRateLimit,
  rateLimitExceededResponse,
  withRateLimitHeaders,
  type RateLimitRule,
} from "@/lib/api/rate-limit";

const RATE_LIMIT: RateLimitRule = {
  scope: "admin-login",
  limit: 8,
  windowMs: 10 * 60_000,
  globalLimit: 60,
};

async function handlePost(request: Request): Promise<Response> {
  if (!isSameOriginRequest(request)) {
    return forbiddenOriginResponse();
  }

  const body = await readJsonObject(request);
  if (!body.ok) {
    return body.response;
  }

  const parsed = parseAdminLoginInput(body.value);
  if (!parsed.ok) {
    return jsonError(400, {
      code: "VALIDATION_ERROR",
      message: "Проверьте логин и пароль.",
      fields: parsed.fields,
    });
  }

  const config = readAdminAuthConfig();
  if (!config) {
    return jsonError(503, {
      code: "ADMIN_AUTH_NOT_CONFIGURED",
      message: "Вход администратора временно недоступен: сервер не настроен.",
    });
  }

  if (!verifyAdminCredentials(parsed.value, config)) {
    return jsonError(401, {
      code: "INVALID_CREDENTIALS",
      message: "Неверный логин или пароль.",
    });
  }

  const session = issueAdminSession(config);
  if (!session) {
    return jsonError(503, {
      code: "ADMIN_AUTH_NOT_CONFIGURED",
      message: "Вход администратора временно недоступен: сервер не настроен.",
    });
  }

  return jsonSuccess<AdminLoginData>(
    { authenticated: true, expiresAt: session.expiresAt.toISOString() },
    200,
    { "Set-Cookie": session.cookie },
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
