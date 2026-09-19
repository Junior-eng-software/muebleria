import { beforeEach, describe, expect, it, vi } from "vitest";

import { CSRF_COOKIE_NAME } from "../../../lib/csrf-constants";
import { verifyCsrfToken } from "../../../lib/server/csrf";
import { getSetCookieHeaders } from "../../../lib/server/set-cookie";
import { GET as recoverCsrf } from "./csrf/route";
import { POST as login } from "./login/route";
import { POST as logout } from "./logout/route";
import { POST as refresh } from "./refresh/route";

const accessCookie =
  "muebleria_access=test-access; Path=/; HttpOnly; Secure; SameSite=Strict";

function refreshCookie(value: string) {
  return `muebleria_refresh=${value}; Path=/api/v1/auth; Expires=Fri, 26 Sep 2026 03:00:00 GMT; HttpOnly; Secure; SameSite=Strict`;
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
    expect(csrfSetCookie).toContain("Path=/");
    expect(csrfSetCookie?.toLowerCase()).toContain("samesite=strict");
    expect(csrfSetCookie).toContain("Secure");
    expect(csrfSetCookie).not.toContain("HttpOnly");
    await expect(
      verifyCsrfToken(getCookieValue(csrfSetCookie!), "login-session"),
    ).resolves.toBe(true);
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

  it("rotates CSRF after refresh and binds it to the new refresh session", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      backendResponse(200, {}, [
        accessCookie,
        refreshCookie("rotated-session"),
      ]),
    );

    const response = await refresh(
      new Request("http://localhost:3000/api/auth/refresh", {
        method: "POST",
        headers: { cookie: "muebleria_refresh=old-session" },
      }),
    );
    const csrfToken = getCookieValue(getCsrfSetCookie(response)!);

    await expect(verifyCsrfToken(csrfToken, "rotated-session")).resolves.toBe(
      true,
    );
    await expect(verifyCsrfToken(csrfToken, "old-session")).resolves.toBe(
      false,
    );
  });

  it("recovers CSRF only after validating a real authenticated session", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      backendResponse(200, { roles: ["Admin"] }),
    );

    const response = await recoverCsrf(
      new Request("http://localhost:3000/api/auth/csrf", {
        headers: {
          cookie:
            "muebleria_access=test-access; muebleria_refresh=recovery-session",
        },
      }),
    );
    const csrfToken = getCookieValue(getCsrfSetCookie(response)!);

    expect(response.status).toBe(204);
    expect(response.headers.get("cache-control")).toContain("no-store");
    await expect(verifyCsrfToken(csrfToken, "recovery-session")).resolves.toBe(
      true,
    );
  });

  it("returns 401 from recovery when no authenticated session exists", async () => {
    const withoutRefresh = await recoverCsrf(
      new Request("http://localhost:3000/api/auth/csrf"),
    );
    vi.mocked(fetch).mockResolvedValueOnce(backendResponse(401, {}));
    const invalidSession = await recoverCsrf(
      new Request("http://localhost:3000/api/auth/csrf", {
        headers: {
          cookie: "muebleria_access=invalid; muebleria_refresh=invalid-session",
        },
      }),
    );

    expect(withoutRefresh.status).toBe(401);
    expect(invalidSession.status).toBe(401);
  });

  it("clears the CSRF cookie only after successful logout", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      backendResponse(204, {}, [
        "muebleria_access=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict",
        "muebleria_refresh=; Path=/api/v1/auth; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict",
      ]),
    );

    const response = await logout(
      new Request("http://localhost:3000/api/auth/logout", {
        method: "POST",
        headers: { cookie: "muebleria_refresh=test-session" },
      }),
    );
    const csrfSetCookie = getCsrfSetCookie(response);

    expect(response.status).toBe(204);
    expect(csrfSetCookie).toContain(`${CSRF_COOKIE_NAME}=`);
    expect(csrfSetCookie).toContain("Expires=Thu, 01 Jan 1970 00:00:00 GMT");
  });
});
