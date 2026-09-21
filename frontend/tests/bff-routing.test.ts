import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

describe("BFF routing security", () => {
  it("has no rewrite or generic proxy that can bypass the BFF", () => {
    const projectRoot = process.cwd();
    const nextConfig = readFileSync(
      resolve(projectRoot, "next.config.mjs"),
      "utf8",
    );

    expect(nextConfig).not.toMatch(/rewrites\s*\(/u);
    expect(nextConfig).not.toContain("onrender.com");
    expect(existsSync(resolve(projectRoot, "vercel.json"))).toBe(false);
  });

  it("keeps authentication tokens out of browser storage", () => {
    const projectRoot = process.cwd();
    const apiSource = readFileSync(resolve(projectRoot, "lib/api.ts"), "utf8");
    const csrfSource = readFileSync(
      resolve(projectRoot, "lib/csrf-client.ts"),
      "utf8",
    );

    expect(`${apiSource}\n${csrfSource}`).not.toMatch(
      /localStorage|sessionStorage/u,
    );
  });

  it("keeps category routes constrained to the fixed administrative backend path", () => {
    const projectRoot = process.cwd();
    const proxySource = readFileSync(
      resolve(projectRoot, "app/api/admin/categories/proxy.ts"),
      "utf8",
    );
    const clientSource = readFileSync(
      resolve(projectRoot, "lib/admin/categories.ts"),
      "utf8",
    );

    expect(proxySource).toContain('"/api/v1/admin/categories"');
    expect(proxySource).not.toMatch(/searchParams|backendUrl|new URL\(/u);
    expect(clientSource).toContain('"/api/admin/categories"');
    expect(clientSource).not.toContain("BACKEND_API_URL");
    expect(`${proxySource}\n${clientSource}`).not.toMatch(
      /localStorage|sessionStorage/u,
    );
  });
});
