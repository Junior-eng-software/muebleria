import { NextRequest, NextResponse } from "next/server";

import { getAuthenticationCookieHeader } from "./lib/auth-cookies";

export async function middleware(request: NextRequest) {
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
  matcher: "/admin/:path*",
};
