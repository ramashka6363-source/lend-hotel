import { jsonError } from "./http";

/**
 * Проверка Origin/Referer/Sec-Fetch-Site для изменяющих запросов.
 * Не-браузерные клиенты без этих заголовков допускаются: cookie сессии
 * дополнительно защищена SameSite=Lax, а Route Handlers требуют сессию.
 */
export function isSameOriginRequest(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }

  const allowedOrigins = new Set<string>();

  try {
    allowedOrigins.add(new URL(request.url).origin);
  } catch {
    // Некорректный request.url не должен ослаблять проверку.
  }

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const requestProto = (() => {
    try {
      return new URL(request.url).protocol.replace(/:$/, "");
    } catch {
      return "";
    }
  })();
  const proto = forwardedProto || requestProto;
  if (host && proto) {
    allowedOrigins.add(`${proto}://${host}`);
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl) {
    try {
      allowedOrigins.add(new URL(siteUrl).origin);
    } catch {
      // Некорректный NEXT_PUBLIC_SITE_URL игнорируется для этой проверки.
    }
  }

  const origin = request.headers.get("origin");
  if (origin) {
    return allowedOrigins.has(origin);
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return allowedOrigins.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  return true;
}

export function forbiddenOriginResponse(): Response {
  return jsonError(403, {
    code: "FORBIDDEN_ORIGIN",
    message: "Запрос отклонён: недопустимый источник.",
  });
}
