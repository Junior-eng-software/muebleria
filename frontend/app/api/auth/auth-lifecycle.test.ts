import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
} from "../../../lib/csrf-constants";
import { createCsrfToken, verifyCsrfToken } from "../../../lib/server/csrf";
import { getSetCookieHeaders } from "../../../lib/server/set-cookie";
import { middleware } from "../../../middleware";
import { GET as recoverCsrf } from "./csrf/route";
import { POST as login } from "./login/route";
import { POST as logout } from "./logout/route";
import { POST as refresh } from "./refresh/route";

const accessExpires = new Date(Date.now() + 10 * 60 * 1000).toUTCString();
const accessCookie = `muebleria_access=test-access; Path=/; Expires=${accessExpires}; HttpOnly; Secure; SameSite=Strict`;
const rotatedAccessCookie =
  "muebleria_access=rotated-access; Path=/; HttpOnly; Secure; SameSite=Strict";

function refreshCookie(value: string) {
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toUTCString();
  return `muebleria_refresh=${value}; Path=/api/v1/auth; Expires=${expires}; HttpOnly; Secure; SameSite=Strict`;
}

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

function getCsrfSetCookie(response: Response): string | undefined {
  return getSetCookieHeaders(response.headers).find((cookie) =>
    cookie.startsWith(`${CSRF_COOKIE_NAME}=`),
  );
}

function getCookieValue(setCookie: string): string {
  return setCookie.slice(setCookie.indexOf("=") + 1, setCookie.indexOf(";"));
}

describe("authentication CSRF lifecycle", () => {
  beforeEach(() => {
    vi.stubEnv("BACKEND_API_URL", "http://localhost:5223");
    vi.stubEnv("CSRF_SECRET", "test-csrf-secret-with-at-least-32-bytes-long");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubGlobal("fetch", vi.fn());
  });

  it("keeps login working and emits a signed, session-bound CSRF cookie", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      backendResponse(200, { roles: ["Admin"] }, [
        accessCookie,
        refreshCookie("login-session"),
      ]),
    );

    const response = await login(
      new Request("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "admin@example.test",
          password: "ValidPassword1!",
        }),
      }),
    );
    const csrfSetCookie = getCsrfSetCookie(response);

    expect(response.status).toBe(200);
    expect(csrfSetCookie).toContain("Path=/;");
    expect(csrfSetCookie).toContain(`Expires=${accessExpires}`);
    expect(csrfSetCookie?.toLowerCase()).toContain("samesite=strict");
    expect(csrfSetCookie).toContain("Secure");
    expect(csrfSetCookie).not.toContain("HttpOnly");
    await expect(
      verifyCsrfToken(getCookieValue(csrfSetCookie!), "test-access"),
    ).resolves.toBe(true);
    const cookies = getSetCookieHeaders(response.headers);
    expect(
      cookies.find((cookie) => cookie.startsWith("muebleria_access=")),
    ).toContain("Path=/;");
    expect(
      cookies.find((cookie) => cookie.startsWith("muebleria_refresh=")),
    ).toContain("Path=/api/auth;");
    expect(
      cookies.find((cookie) => cookie.startsWith("muebleria_refresh=")),
    ).not.toContain("Path=/;");
  });

  it("fails before creating a backend session when CSRF_SECRET is missing", async () => {
    vi.stubEnv("CSRF_SECRET", "");

    await expect(
      login(
        new Request("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: "admin@example.test",
            password: "ValidPassword1!",
          }),
        }),
      ),
    ).rejects.toThrow("CSRF_SECRET must contain at least 32 bytes.");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rotates CSRF after refresh and rejects the old token against the new access cookie", async () => {
    const oldToken = await createCsrfToken("old-access");
    vi.mocked(fetch).mockResolvedValueOnce(
      backendResponse(200, {}, [
        rotatedAccessCookie,
        refreshCookie("rotated-session"),
      ]),
    );

    const response = await refresh(
      new Request("http://localhost:3000/api/auth/refresh", {
        method: "POST",
        headers: {
          cookie: "muebleria_access=old-access; muebleria_refresh=old-session",
        },
      }),
    );
    const csrfToken = getCookieValue(getCsrfSetCookie(response)!);

    await expect(verifyCsrfToken(csrfToken, "rotated-access")).resolves.toBe(
      true,
    );
    await expect(verifyCsrfToken(oldToken, "rotated-access")).resolves.toBe(
      false,
    );
    const oldWrite = await middleware(
      new NextRequest("http://localhost:3000/api/admin/categories", {
        method: "POST",
        headers: {
          cookie: `muebleria_access=rotated-access; ${CSRF_COOKIE_NAME}=${oldToken}`,
          [CSRF_HEADER_NAME]: oldToken,
        },
      }),
    );
    const newWrite = await middleware(
      new NextRequest("http://localhost:3000/api/admin/categories", {
        method: "POST",
        headers: {
          cookie: `muebleria_access=rotated-access; ${CSRF_COOKIE_NAME}=${csrfToken}`,
          [CSRF_HEADER_NAME]: csrfToken,
        },
      }),
    );
    expect(oldWrite.status).toBe(403);
    expect(newWrite.headers.get("x-middleware-next")).toBe("1");
    expect(
      getSetCookieHeaders(response.headers).find((cookie) =>
        cookie.startsWith("muebleria_refresh="),
      ),
    ).toContain("Path=/api/auth;");
  });

  it("recovers CSRF only after validating a real authenticated session", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      backendResponse(200, { roles: ["Admin"] }),
    );

    const response = await recoverCsrf(
      new Request("http://localhost:3000/api/auth/csrf", {
        headers: {
          cookie: "muebleria_access=test-access",
        },
      }),
    );
    const csrfToken = getCookieValue(getCsrfSetCookie(response)!);

    expect(response.status).toBe(204);
    expect(response.headers.get("cache-control")).toContain("no-store");
    await expect(verifyCsrfToken(csrfToken, "test-access")).resolves.toBe(true);
  });

  it("returns 401 from recovery when no authenticated session exists", async () => {
    const withoutAccess = await recoverCsrf(
      new Request("http://localhost:3000/api/auth/csrf"),
    );
    vi.mocked(fetch).mockResolvedValueOnce(backendResponse(401, {}));
    const invalidSession = await recoverCsrf(
      new Request("http://localhost:3000/api/auth/csrf", {
        headers: {
          cookie: "muebleria_access=invalid",
        },
      }),
    );

    expect(withoutAccess.status).toBe(401);
    expect(invalidSession.status).toBe(401);
  });

  it("clears the CSRF cookie only after successful logout", async () => {
    const token = await createCsrfToken("test-access");
    vi.mocked(fetch).mockResolvedValueOnce(
      backendResponse(204, {}, [
        "muebleria_access=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict",
        "muebleria_refresh=; Path=/api/v1/auth; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict",
      ]),
    );

    const request = new Request("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: {
        cookie: `muebleria_access=test-access; muebleria_refresh=test-session; ${CSRF_COOKIE_NAME}=${token}`,
        [CSRF_HEADER_NAME]: token,
      },
    });
    const middlewareResponse = await middleware(new NextRequest(request));
    expect(middlewareResponse.headers.get("x-middleware-next")).toBe("1");
    const response = await logout(request);
    const csrfSetCookie = getCsrfSetCookie(response);

    expect(response.status).toBe(204);
    expect(csrfSetCookie).toContain(`${CSRF_COOKIE_NAME}=`);
    expect(csrfSetCookie).toContain("Expires=Thu, 01 Jan 1970 00:00:00 GMT");
  });

  it("does not revoke or clear auth cookies when logout CSRF is invalid", async () => {
    const token = await createCsrfToken("another-access");
    const response = await middleware(
      new NextRequest("http://localhost:3000/api/auth/logout", {
        method: "POST",
        headers: {
          cookie: `muebleria_access=test-access; muebleria_refresh=test-session; ${CSRF_COOKIE_NAME}=${token}`,
          [CSRF_HEADER_NAME]: token,
        },
      }),
    );

    expect(response.status).toBe(403);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});
