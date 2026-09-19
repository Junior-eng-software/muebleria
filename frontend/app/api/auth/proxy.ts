import { NextResponse } from "next/server";

import { getAuthenticationCookieHeader } from "../../../lib/auth-cookies";

type HeadersWithGetSetCookie = Headers & {
  getSetCookie?: () => string[];
};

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

/** Splits a combined Set-Cookie value without splitting the comma in Expires. */
export function splitSetCookieHeader(headerValue: string): string[] {
  const cookies: string[] = [];
  let start = 0;
  let insideExpiresAttribute = false;

  for (let index = 0; index < headerValue.length; index += 1) {
    if (headerValue.slice(index, index + 8).toLowerCase() === "expires=") {
      insideExpiresAttribute = true;
      index += 7;
      continue;
    }

    if (headerValue[index] === ";") {
      insideExpiresAttribute = false;
      continue;
    }

    const startsNextCookie = /^,\s*[^=;,\s]+\s*=/.test(
      headerValue.slice(index),
    );

    if (
      headerValue[index] === "," &&
      (!insideExpiresAttribute || startsNextCookie)
    ) {
      cookies.push(headerValue.slice(start, index).trim());
      start = index + 1;
    }
  }

  cookies.push(headerValue.slice(start).trim());
  return cookies.filter(Boolean);
}

function getSetCookieHeaders(headers: Headers): string[] {
  const nativeGetSetCookie = (headers as HeadersWithGetSetCookie).getSetCookie;

  if (nativeGetSetCookie) {
    return nativeGetSetCookie.call(headers);
  }

  const combinedHeader = headers.get("set-cookie");
  return combinedHeader ? splitSetCookieHeader(combinedHeader) : [];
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

/** Proxies a backend endpoint while retaining its useful HTTP contract. */
export async function proxyBackendRequest(
  request: Request,
  backendPath: string,
): Promise<NextResponse> {
  const requestBody =
    request.method === "GET" || request.method === "HEAD"
      ? undefined
      : await request.text();
  const backendResponse = await fetch(
    new URL(backendPath, getBackendApiUrl()),
    {
      method: request.method,
      headers: buildBackendRequestHeaders(request),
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
