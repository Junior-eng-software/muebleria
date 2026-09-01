import { NextRequest, NextResponse } from "next/server";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL;

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/admin/login") {
    return NextResponse.next();
  }

  if (!apiBaseUrl) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  try {
    const response = await fetch(new URL("/api/v1/auth/me", apiBaseUrl), {
      headers: { cookie: request.headers.get("cookie") ?? "" },
      cache: "no-store"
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
  matcher: "/admin/:path*"
};
