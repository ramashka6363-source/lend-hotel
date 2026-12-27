import { NextResponse, type NextRequest } from "next/server";

import { readAdminAuthConfig } from "@/lib/admin/config";
import { ADMIN_SESSION_COOKIE } from "@/lib/admin/constants";
import { verifyAdminSessionToken } from "@/lib/admin/token";

const NO_INDEX_HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
} as const;

function applyAdminHeaders(response: NextResponse): NextResponse {
  for (const [name, value] of Object.entries(NO_INDEX_HEADERS)) {
    response.headers.set(name, value);
  }
  return response;
}

function hasValidAdminSession(request: NextRequest): boolean {
  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) {
    return false;
  }

  const config = readAdminAuthConfig();
  if (!config) {
    return false;
  }

  return verifyAdminSessionToken(token, config) !== null;
}

/**
 * Ранние редиректы для страниц /admin. Это только UX-слой: каждая страница
 * и каждый административный Route Handler независимо проверяют сессию.
 */
export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const isLoginPage = pathname === "/admin/login";
  const authenticated = hasValidAdminSession(request);

  if (!isLoginPage && !authenticated) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return applyAdminHeaders(NextResponse.redirect(url));
  }

  if (isLoginPage && authenticated) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    url.search = "";
    return applyAdminHeaders(NextResponse.redirect(url));
  }

  return applyAdminHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
