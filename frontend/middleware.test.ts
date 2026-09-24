import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "./lib/csrf-constants";
import { createCsrfToken } from "./lib/server/csrf";
import { middleware } from "./middleware";

describe("admin middleware", () => {
  beforeEach(() => {
    vi.stubEnv("BACKEND_API_URL", "http://localhost:5223");
    vi.stubEnv("CSRF_SECRET", "test-csrf-secret-with-at-least-32-bytes-long");
    vi.stubGlobal("fetch", vi.fn());
  });

  it("redirects an unauthenticated request without granting access", async () => {
    const response = await middleware(
      new NextRequest("http://localhost:3000/admin"),
    );

    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/admin/login",
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it("validates a presented cookie with the backend instead of trusting its presence", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 401 }));

    const response = await middleware(
      new NextRequest("http://localhost:3000/admin", {
        headers: { cookie: "muebleria_access=invalid" },
      }),
    );

    expect(fetch).toHaveBeenCalledOnce();
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/admin/login",
    );
  });

  it("allows access only after a successful backend session check", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 200 }));

    const response = await middleware(
      new NextRequest("http://localhost:3000/admin", {
        headers: { cookie: "muebleria_access=valid; unrelated=value" },
      }),
    );

    expect(response.headers.get("x-middleware-next")).toBe("1");
    const backendRequest = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    expect(new Headers(backendRequest.headers).get("cookie")).toBe(
      "muebleria_access=valid",
    );
  });

  it("rejects a new, non-enumerated administrative write without CSRF", async () => {
    const response = await middleware(
      new NextRequest("http://localhost:3000/api/admin/future-resource", {
        method: "POST",
        headers: { cookie: "muebleria_access=test-session" },
      }),
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: { code: "CSRF_VALIDATION_FAILED" },
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("also protects a write mounted at the administrative API root", async () => {
    const response = await middleware(
      new NextRequest("http://localhost:3000/api/admin", {
        method: "POST",
        headers: { cookie: "muebleria_access=test-session" },
      }),
    );

    expect(response.status).toBe(403);
  });

  it("rejects a protected write when the CSRF header is missing", async () => {
    const token = await createCsrfToken("test-session");
    const response = await middleware(
      new NextRequest("http://localhost:3000/api/admin/categories", {
        method: "PUT",
        headers: {
          cookie: `muebleria_access=test-session; ${CSRF_COOKIE_NAME}=${token}`,
        },
      }),
    );

    expect(response.status).toBe(403);
  });

  it("rejects a protected write when the CSRF cookie is missing", async () => {
    const token = await createCsrfToken("test-session");
    const response = await middleware(
      new NextRequest("http://localhost:3000/api/admin/categories", {
        method: "DELETE",
        headers: {
          cookie: "muebleria_access=test-session",
          [CSRF_HEADER_NAME]: token,
        },
      }),
    );

    expect(response.status).toBe(403);
  });

  it("rejects a tampered signed token", async () => {
    const validToken = await createCsrfToken("test-session");
    const segments = validToken.split(".");
    segments[2] = `${segments[2][0] === "a" ? "b" : "a"}${segments[2].slice(1)}`;
    const tamperedToken = segments.join(".");
    const response = await middleware(
      new NextRequest("http://localhost:3000/api/admin/categories", {
        method: "PATCH",
        headers: {
          cookie: `muebleria_access=test-session; ${CSRF_COOKIE_NAME}=${tamperedToken}`,
          [CSRF_HEADER_NAME]: tamperedToken,
        },
      }),
    );

    expect(response.status).toBe(403);
  });

  it("rejects different valid values in the CSRF cookie and header", async () => {
    const cookieToken = await createCsrfToken("test-session");
    const headerToken = await createCsrfToken("test-session");
    const response = await middleware(
      new NextRequest("http://localhost:3000/api/admin/categories", {
        method: "POST",
        headers: {
          cookie: `muebleria_access=test-session; ${CSRF_COOKIE_NAME}=${cookieToken}`,
          [CSRF_HEADER_NAME]: headerToken,
        },
      }),
    );

    expect(response.status).toBe(403);
  });

  it("rejects a valid token bound to another access session", async () => {
    const token = await createCsrfToken("first-session");
    const response = await middleware(
      new NextRequest("http://localhost:3000/api/admin/categories", {
        method: "POST",
        headers: {
          cookie: `muebleria_access=second-session; ${CSRF_COOKIE_NAME}=${token}`,
          [CSRF_HEADER_NAME]: token,
        },
      }),
    );

    expect(response.status).toBe(403);
  });

  it("allows a protected write with a matching signed token", async () => {
    const token = await createCsrfToken("test-session");
    const response = await middleware(
      new NextRequest("http://localhost:3000/api/admin/categories", {
        method: "POST",
        headers: {
          cookie: `muebleria_access=test-session; ${CSRF_COOKIE_NAME}=${token}`,
          [CSRF_HEADER_NAME]: token,
        },
      }),
    );

    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("does not require CSRF for safe methods or login", async () => {
    const getResponse = await middleware(
      new NextRequest("http://localhost:3000/api/admin/categories", {
        method: "GET",
        headers: { cookie: "muebleria_access=test-session" },
      }),
    );
    const loginResponse = await middleware(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
      }),
    );

    expect(getResponse.headers.get("x-middleware-next")).toBe("1");
    expect(loginResponse.headers.get("x-middleware-next")).toBe("1");
  });

  it("rejects logout without CSRF before the backend can revoke or clear a session", async () => {
    const response = await middleware(
      new NextRequest("http://localhost:3000/api/auth/logout", {
        method: "POST",
        headers: { cookie: "muebleria_access=test-session" },
      }),
    );

    expect(response.status).toBe(403);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("allows logout to reach its handler when CSRF is valid", async () => {
    const token = await createCsrfToken("test-session");
    const response = await middleware(
      new NextRequest("http://localhost:3000/api/auth/logout", {
        method: "POST",
        headers: {
          cookie: `muebleria_access=test-session; muebleria_refresh=refresh-session; ${CSRF_COOKIE_NAME}=${token}`,
          [CSRF_HEADER_NAME]: token,
        },
      }),
    );

    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("returns 401 without access so the shared client can renew it once", async () => {
    const token = await createCsrfToken("expired-access");
    const response = await middleware(
      new NextRequest("http://localhost:3000/api/admin/categories", {
        method: "POST",
        headers: {
          cookie: `muebleria_refresh=refresh-session; ${CSRF_COOKIE_NAME}=${token}`,
          [CSRF_HEADER_NAME]: token,
        },
      }),
    );

    expect(response.status).toBe(401);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});
