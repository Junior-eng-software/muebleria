import { NextResponse } from "next/server";

import {
  assertCsrfConfigured,
  clearCsrfCookie,
  issueCsrfCookieFromSessionResponse,
} from "../../../../lib/server/csrf";
import { proxyBackendRequest } from "../proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(request: Request) {
  assertCsrfConfigured();
  const response = await proxyBackendRequest(request, "/api/v1/auth/refresh");

  if (response.ok && !(await issueCsrfCookieFromSessionResponse(response))) {
    return NextResponse.json(
      { error: { code: "BFF_SESSION_COOKIE_MISSING" } },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (response.status === 401) {
    clearCsrfCookie(response);
  }

  return response;
}
