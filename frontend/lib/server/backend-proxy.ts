import { NextResponse } from "next/server";

import { getAuthenticationCookieHeader } from "../auth-cookies";
import { getSetCookieHeaders } from "./set-cookie";

function getBackendApiUrl(): URL {
  const configuredUrl = process.env.BACKEND_API_URL;

  if (!configuredUrl) {
    throw new Error("BACKEND_API_URL is not configured.");
  }

  const backendApiUrl = new URL(configuredUrl);

  if (
    backendApiUrl.protocol !== "http:" &&
    backendApiUrl.protocol !== "https:"
  ) {
    throw new Error("BACKEND_API_URL must use HTTP or HTTPS.");
  }

  return backendApiUrl;
}

/**
 * The API's refresh cookie is scoped to /api/v1/auth. At the Vercel origin the
 * equivalent BFF routes live under /api/auth, so only that Path is rewritten.
 */
export function normalizeAuthenticationCookiePath(setCookie: string): string {
  return setCookie.replace(
    /(^|;\s*)Path=\/api\/v1\/auth(?=;|$)/i,
    "$1Path=/api/auth",
  );
}

function buildBackendRequestHeaders(request: Request): Headers {
  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  const authenticationCookies = getAuthenticationCookieHeader(
    request.headers.get("cookie"),
  );

  if (contentType) {
    headers.set("content-type", contentType);
  }

  if (authenticationCookies) {
    headers.set("cookie", authenticationCookies);
  }

  return headers;
}

/**
 * Proxies a server-controlled backend path while retaining its useful HTTP
 * contract. Route handlers must never derive backendPath from client input.
 */
export async function proxyBackendRequest(
  request: Request,
  backendPath: string,
): Promise<NextResponse> {
  const bodyText =
    request.method === "GET" || request.method === "HEAD" || request.body === null
      ? undefined
      : await request.text();
  const requestBody = bodyText || undefined;
  const requestHeaders = buildBackendRequestHeaders(request);
  if (requestBody === undefined) requestHeaders.delete("content-type");
  const backendResponse = await fetch(
    new URL(backendPath, getBackendApiUrl()),
    {
      method: request.method,
      headers: requestHeaders,
      body: requestBody,
      cache: "no-store",
      redirect: "manual",
    },
  );
  const responseHeaders = new Headers({
    "Cache-Control": "no-store, max-age=0",
    Pragma: "no-cache",
    Vary: "Cookie",
  });
  const contentType = backendResponse.headers.get("content-type");

  if (contentType) {
    responseHeaders.set("content-type", contentType);
  }

  for (const setCookie of getSetCookieHeaders(backendResponse.headers)) {
    responseHeaders.append(
      "set-cookie",
      normalizeAuthenticationCookiePath(setCookie),
    );
  }

  const responseBody =
    backendResponse.status === 204 ? null : await backendResponse.arrayBuffer();
  return new NextResponse(responseBody, {
    status: backendResponse.status,
    headers: responseHeaders,
  });
}
