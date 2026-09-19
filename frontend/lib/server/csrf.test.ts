import { beforeEach, describe, expect, it, vi } from "vitest";

import { createCsrfToken, verifyCsrfToken } from "./csrf";

describe("signed CSRF tokens", () => {
  beforeEach(() => {
    vi.stubEnv("CSRF_SECRET", "test-csrf-secret-with-at-least-32-bytes-long");
  });

  it("creates an unpredictable signed token bound to one refresh session", async () => {
    const first = await createCsrfToken("first-session");
    const second = await createCsrfToken("first-session");

    expect(first).not.toBe(second);
    await expect(verifyCsrfToken(first, "first-session")).resolves.toBe(true);
    await expect(verifyCsrfToken(first, "second-session")).resolves.toBe(false);
  });

  it("rejects expired tokens", async () => {
    const issuedAt = Date.UTC(2026, 0, 1);
    const token = await createCsrfToken("test-session", issuedAt);

    await expect(
      verifyCsrfToken(
        token,
        "test-session",
        issuedAt + 8 * 24 * 60 * 60 * 1000,
      ),
    ).resolves.toBe(false);
  });
});
