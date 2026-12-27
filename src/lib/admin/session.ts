import { cookies } from "next/headers";

import { jsonError } from "@/lib/api/http";
import { readAdminAuthConfig, type AdminAuthConfig } from "./config";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_TTL_SECONDS } from "./constants";
import {
  createAdminSessionToken,
  verifyAdminSessionToken,
  type AdminSession,
} from "./token";

export { ADMIN_SESSION_COOKIE } from "./constants";

function cookieBaseAttributes(): string[] {
  const attributes = ["Path=/", "HttpOnly", "SameSite=Lax"];
  if (process.env.NODE_ENV === "production") {
    attributes.push("Secure");
  }
  return attributes;
}

export function buildAdminSessionCookie(token: string, expiresAt: Date): string {
  const maxAge = Math.max(
    0,
    Math.min(
      ADMIN_SESSION_TTL_SECONDS,
      Math.ceil((expiresAt.getTime() - Date.now()) / 1_000),
    ),
  );

  return [
    `${ADMIN_SESSION_COOKIE}=${token}`,
    ...cookieBaseAttributes(),
    `Max-Age=${maxAge}`,
    `Expires=${expiresAt.toUTCString()}`,
  ].join("; ");
}

export function buildClearedAdminSessionCookie(): string {
  return [
    `${ADMIN_SESSION_COOKIE}=`,
    ...cookieBaseAttributes(),
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
  ].join("; ");
}

/**
 * Читает и проверяет сессию из cookie текущего запроса.
 * Вызывается в Server Components, Server Functions и Route Handlers.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }

  const config = readAdminAuthConfig();
  if (!config) {
    return null;
  }

  return verifyAdminSessionToken(token, config);
}

export function issueAdminSession(
  config: AdminAuthConfig | null = readAdminAuthConfig(),
): { cookie: string; expiresAt: Date } | null {
  if (!config) {
    return null;
  }

  const { token, expiresAt } = createAdminSessionToken(config);
  return {
    cookie: buildAdminSessionCookie(token, expiresAt),
    expiresAt,
  };
}

export function unauthorizedAdminResponse(): Response {
  return jsonError(
    401,
    {
      code: "UNAUTHORIZED",
      message: "Требуется вход администратора.",
    },
    { "WWW-Authenticate": 'Session realm="admin"' },
  );
}
