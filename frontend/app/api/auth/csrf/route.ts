import { NextResponse } from "next/server";

import {
  AUTH_REFRESH_COOKIE_NAME,
  getCookieValue,
} from "../../../../lib/auth-cookies";
import {
  assertCsrfConfigured,
  issueCsrfCookie,
} from "../../../../lib/server/csrf";
import { proxyBackendRequest } from "../proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  assertCsrfConfigured();
  const refreshSession = getCookieValue(
    request.headers.get("cookie"),
    AUTH_REFRESH_COOKIE_NAME,
  );

  if (!refreshSession) {
    return NextResponse.json(
      { error: { code: "AUTHENTICATION_REQUIRED" } },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const sessionResponse = await proxyBackendRequest(request, "/api/v1/auth/me");

  if (!sessionResponse.ok) {
    return NextResponse.json(
      { error: { code: "AUTHENTICATION_REQUIRED" } },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const response = new NextResponse(null, {
    status: 204,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      Pragma: "no-cache",
      Vary: "Cookie",
    },
  });
  await issueCsrfCookie(response, refreshSession);
  return response;
}
