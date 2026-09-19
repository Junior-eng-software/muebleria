import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { middleware } from "./middleware";

describe("admin middleware", () => {
  beforeEach(() => {
    vi.stubEnv("BACKEND_API_URL", "http://localhost:5223");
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
});
