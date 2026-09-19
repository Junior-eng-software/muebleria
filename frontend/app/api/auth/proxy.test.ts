import { beforeEach, describe, expect, it, vi } from "vitest";

import { splitSetCookieHeader } from "../../../lib/server/set-cookie";
import {
  normalizeAuthenticationCookiePath,
  proxyBackendRequest,
} from "./proxy";

const accessCookie =
  "muebleria_access=test-access; Path=/; HttpOnly; Secure; SameSite=Strict";
const refreshCookie =
  "muebleria_refresh=test-refresh; Path=/api/v1/auth; HttpOnly; Secure; SameSite=Strict";

function backendResponse(
  status: number,
  body: unknown,
  setCookies: string[] = [],
): Response {
  const headers = new Headers({ "content-type": "application/json" });
  Object.assign(headers, { getSetCookie: () => setCookies });

  return {
    status,
    headers,
    arrayBuffer: async () =>
      new TextEncoder().encode(JSON.stringify(body)).buffer,
  } as Response;
}

function responseSetCookies(response: Response): string[] {
  const headers = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const nativeGetSetCookie = headers.getSetCookie;

  return nativeGetSetCookie
    ? nativeGetSetCookie.call(headers)
    : splitSetCookieHeader(response.headers.get("set-cookie") ?? "");
}

describe("authentication BFF proxy", () => {
  beforeEach(() => {
    vi.stubEnv("BACKEND_API_URL", "http://localhost:5223");
    vi.stubGlobal("fetch", vi.fn());
  });

  it("forwards login method and body, preserves 200, and forwards each Set-Cookie", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      backendResponse(200, { roles: ["Admin"] }, [accessCookie, refreshCookie]),
    );
    const request = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "admin@example.test",
        password: "ValidPassword1!",
      }),
    });

    const response = await proxyBackendRequest(request, "/api/v1/auth/login");

    expect(fetch).toHaveBeenCalledWith(
      new URL("/api/v1/auth/login", "http://localhost:5223"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          email: "admin@example.test",
          password: "ValidPassword1!",
        }),
      }),
    );
    expect(response.status).toBe(200);
    expect(responseSetCookies(response)).toEqual([
      accessCookie,
      normalizeAuthenticationCookiePath(refreshCookie),
    ]);
  });

  it("forwards only authentication cookies to me and preserves a 200 session", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      backendResponse(200, { roles: ["Admin"] }),
    );
    const request = new Request("http://localhost:3000/api/auth/me", {
      headers: { cookie: "unrelated=value; muebleria_access=test-access" },
    });

    const response = await proxyBackendRequest(request, "/api/v1/auth/me");

    expect(fetch).toHaveBeenCalledWith(
      new URL("/api/v1/auth/me", "http://localhost:5223"),
      expect.objectContaining({
        headers: expect.objectContaining({ get: expect.any(Function) }),
      }),
    );
    const backendRequest = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    expect(new Headers(backendRequest.headers).get("cookie")).toBe(
      "muebleria_access=test-access",
    );
    expect(response.status).toBe(200);
  });

  it("preserves an anonymous me 401", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(backendResponse(401, {}));

    const response = await proxyBackendRequest(
      new Request("http://localhost:3000/api/auth/me"),
      "/api/v1/auth/me",
    );

    expect(response.status).toBe(401);
  });

  it("forwards refresh cookies and returns rotated cookies at the BFF path", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      backendResponse(200, {}, [accessCookie, refreshCookie]),
    );
    const response = await proxyBackendRequest(
      new Request("http://localhost:3000/api/auth/refresh", {
        method: "POST",
        headers: {
          cookie:
            "muebleria_access=test-access; muebleria_refresh=test-refresh",
        },
      }),
      "/api/v1/auth/refresh",
    );

    const backendRequest = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    expect(new Headers(backendRequest.headers).get("cookie")).toBe(
      "muebleria_access=test-access; muebleria_refresh=test-refresh",
    );
    expect(responseSetCookies(response)).toEqual([
      accessCookie,
      normalizeAuthenticationCookiePath(refreshCookie),
    ]);
  });

  it("preserves logout 204 and its cookie-expiration headers", async () => {
    const expiredAccessCookie =
      "muebleria_access=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict";
    const expiredRefreshCookie =
      "muebleria_refresh=; Path=/api/v1/auth; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict";
    vi.mocked(fetch).mockResolvedValueOnce(
      backendResponse(204, {}, [expiredAccessCookie, expiredRefreshCookie]),
    );

    const response = await proxyBackendRequest(
      new Request("http://localhost:3000/api/auth/logout", {
        method: "POST",
        headers: {
          cookie:
            "muebleria_access=test-access; muebleria_refresh=test-refresh",
        },
      }),
      "/api/v1/auth/logout",
    );

    expect(response.status).toBe(204);
    expect(responseSetCookies(response)).toEqual([
      expiredAccessCookie,
      normalizeAuthenticationCookiePath(expiredRefreshCookie),
    ]);
  });

  it("does not split the comma inside an Expires attribute when the runtime lacks getSetCookie", () => {
    expect(
      splitSetCookieHeader(
        `${accessCookie}; Expires=Thu, 01 Jan 1970 00:00:00 GMT, ${refreshCookie}`,
      ),
    ).toEqual([
      `${accessCookie}; Expires=Thu, 01 Jan 1970 00:00:00 GMT`,
      refreshCookie,
    ]);
  });
});
