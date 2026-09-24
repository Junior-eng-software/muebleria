import { NextRequest, NextResponse } from "next/server";

import { CSRF_ERROR_CODE } from "./lib/csrf-constants";
import {
  AUTH_ACCESS_COOKIE_NAME,
  getAuthenticationCookieHeader,
  getCookieValue,
} from "./lib/auth-cookies";
import { validateCsrfRequest } from "./lib/server/csrf";

const mutatingMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isCsrfProtectedWrite(request: NextRequest): boolean {
  if (!mutatingMethods.has(request.method)) {
    return false;
  }

  return (
    request.nextUrl.pathname === "/api/auth/logout" ||
    request.nextUrl.pathname === "/api/admin" ||
    request.nextUrl.pathname.startsWith("/api/admin/")
  );
}

export async function middleware(request: NextRequest) {
  if (isCsrfProtectedWrite(request)) {
    if (
      !getCookieValue(request.headers.get("cookie"), AUTH_ACCESS_COOKIE_NAME)
    ) {
      return NextResponse.json(
        { error: { code: "AUTHENTICATION_REQUIRED" } },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (!(await validateCsrfRequest(request))) {
      return NextResponse.json(
        { error: { code: CSRF_ERROR_CODE } },
        {
          status: 403,
          headers: { "Cache-Control": "no-store" },
        },
      );
    }

    return NextResponse.next();
  }

  if (!request.nextUrl.pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  if (request.nextUrl.pathname === "/admin/login") {
    return NextResponse.next();
  }

  const apiBaseUrl = process.env.BACKEND_API_URL;
  const authenticationCookies = getAuthenticationCookieHeader(
    request.headers.get("cookie"),
  );

  if (!apiBaseUrl || !authenticationCookies) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  try {
    const response = await fetch(new URL("/api/v1/auth/me", apiBaseUrl), {
      headers: { cookie: authenticationCookies },
      cache: "no-store",
    });

    if (response.ok) {
      return NextResponse.next();
    }
  } catch {
    // A failed session validation must not grant access to the administrative area.
  }

  return NextResponse.redirect(new URL("/admin/login", request.url));
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/api/auth/logout"],
};
