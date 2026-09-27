import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError, getCurrentSession, getHealth, login, logout } from "./api";
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "./csrf-constants";

const session = {
  userId: "user-1",
  email: "admin@example.test",
  roles: ["Admin"],
};

function jsonResponse(status: number, body: unknown = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("API authentication client", () => {
  beforeEach(() => {
    document.cookie = `${CSRF_COOKIE_NAME}=; Max-Age=0; Path=/`;
    vi.stubGlobal("fetch", vi.fn());
  });

  it("sends a successful login with browser-managed credentials and then reads the session", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(200, session))
      .mockResolvedValueOnce(jsonResponse(200, session));

    await expect(
      login("admin@example.test", "ValidPassword1!"),
    ).resolves.toEqual(session);
    expect(fetch).toHaveBeenNthCalledWith(
      1,
      "/api/auth/login",
      expect.objectContaining({ credentials: "include", method: "POST" }),
    );
  });

  it.each([401, 429])(
    "surfaces login HTTP %s without attempting refresh",
    async (status) => {
      vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(status));

      await expect(login("admin@example.test", "wrong")).rejects.toMatchObject({
        status,
      });
      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );

  it("returns a valid current session", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(200, session));

    await expect(getCurrentSession()).resolves.toEqual(session);
  });

  it("reads health through the same-origin BFF", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      jsonResponse(200, { status: "healthy" }),
    );

    await expect(getHealth()).resolves.toEqual({ status: "healthy" });
    expect(fetch).toHaveBeenCalledWith(
      "/api/health",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("retries a protected request once after a successful refresh", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(401))
      .mockResolvedValueOnce(jsonResponse(200))
      .mockResolvedValueOnce(jsonResponse(200, session));

    await expect(getCurrentSession()).resolves.toEqual(session);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("ends the session when refresh fails", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(401))
      .mockResolvedValueOnce(jsonResponse(401));

    await expect(getCurrentSession()).rejects.toMatchObject({
      status: 401,
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("does not loop when the retry also returns 401", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(401))
      .mockResolvedValueOnce(jsonResponse(200))
      .mockResolvedValueOnce(jsonResponse(401));

    await expect(getCurrentSession()).rejects.toMatchObject({ status: 401 });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("logs out without attempting to delete HttpOnly cookies in JavaScript", async () => {
    document.cookie = `${CSRF_COOKIE_NAME}=test-csrf; Path=/`;
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(logout()).resolves.toBeUndefined();
    expect(fetch).toHaveBeenCalledWith(
      "/api/auth/logout",
      expect.objectContaining({
        credentials: "include",
        method: "POST",
        headers: expect.any(Headers),
      }),
    );
    const logoutInit = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    expect(new Headers(logoutInit.headers).get(CSRF_HEADER_NAME)).toBe(
      "test-csrf",
    );
  });

  it("does not refresh or retry a logout rejected with CSRF 403", async () => {
    document.cookie = `${CSRF_COOKIE_NAME}=test-csrf; Path=/`;
    vi.mocked(fetch).mockResolvedValueOnce(
      jsonResponse(403, {
        error: { code: "CSRF_VALIDATION_FAILED" },
      }),
    );

    await expect(logout()).rejects.toMatchObject({ status: 403 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("renews missing access once before retrying logout with rotated CSRF", async () => {
    document.cookie = `${CSRF_COOKIE_NAME}=old-csrf; Path=/`;
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(401))
      .mockImplementationOnce(async () => {
        document.cookie = `${CSRF_COOKIE_NAME}=new-csrf; Path=/`;
        return new Response(null, { status: 200 });
      })
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(logout()).resolves.toBeUndefined();
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(vi.mocked(fetch).mock.calls[1][0]).toBe("/api/auth/refresh");
    const retry = vi.mocked(fetch).mock.calls[2][1] as RequestInit;
    expect(new Headers(retry.headers).get(CSRF_HEADER_NAME)).toBe("new-csrf");
  });
});
