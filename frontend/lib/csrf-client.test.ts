import { beforeEach, describe, expect, it, vi } from "vitest";

import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "./csrf-constants";
import { csrfProtectedFetch, readCsrfCookie } from "./csrf-client";

function clearCsrfCookie() {
  document.cookie = `${CSRF_COOKIE_NAME}=; Max-Age=0; Path=/`;
}

describe("CSRF-aware client helper", () => {
  beforeEach(() => {
    clearCsrfCookie();
    vi.stubGlobal("fetch", vi.fn());
  });

  it("recovers a missing CSRF cookie before sending one protected write", async () => {
    vi.mocked(fetch)
      .mockImplementationOnce(async () => {
        document.cookie = `${CSRF_COOKIE_NAME}=recovered-token; Path=/`;
        return new Response(null, { status: 204 });
      })
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await csrfProtectedFetch("/api/admin/categories", { method: "POST" });

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenNthCalledWith(
      1,
      "/api/auth/csrf",
      expect.objectContaining({ method: "GET" }),
    );
    const writeInit = vi.mocked(fetch).mock.calls[1][1] as RequestInit;
    expect(new Headers(writeInit.headers).get(CSRF_HEADER_NAME)).toBe(
      "recovered-token",
    );
  });

  it("uses one refresh when recovery reports an expired access session", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockImplementationOnce(async () => {
        document.cookie = `${CSRF_COOKIE_NAME}=rotated-token; Path=/`;
        return new Response(null, { status: 200 });
      })
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await csrfProtectedFetch("/api/admin/categories", { method: "POST" });

    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      "/api/auth/refresh",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("adds the CSRF header only to mutating calls made through the protected helper", async () => {
    document.cookie = `${CSRF_COOKIE_NAME}=existing-token; Path=/`;
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await csrfProtectedFetch("/api/admin/categories", { method: "GET" });
    await csrfProtectedFetch("/api/admin/categories", { method: "DELETE" });

    const getInit = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    const deleteInit = vi.mocked(fetch).mock.calls[1][1] as RequestInit;
    expect(new Headers(getInit.headers).has(CSRF_HEADER_NAME)).toBe(false);
    expect(new Headers(deleteInit.headers).get(CSRF_HEADER_NAME)).toBe(
      "existing-token",
    );
  });

  it("never treats HttpOnly authentication cookie names as a readable CSRF token", () => {
    expect(
      readCsrfCookie(
        "muebleria_access=test-access; muebleria_refresh=test-refresh",
      ),
    ).toBeUndefined();
  });
});
