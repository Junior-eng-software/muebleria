import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "../api";
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "../csrf-constants";
import { categoryRequestMessage } from "./category-errors";
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  removeAttributeDefinition,
  updateAttributeDefinition,
} from "./categories";

const category = {
  id: "category-id",
  name: "Sofás",
  slug: "sofas",
  attributes: [],
};

function jsonResponse(status: number, body: unknown = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("category administration client", () => {
  beforeEach(() => {
    document.cookie = `${CSRF_COOKIE_NAME}=; Max-Age=0; Path=/`;
    vi.stubGlobal("fetch", vi.fn());
  });

  it("uses only same-origin GET routes for list and detail", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(200, [category]))
      .mockResolvedValueOnce(jsonResponse(200, category));

    await expect(listCategories()).resolves.toEqual([category]);
    await expect(getCategory("category-id")).resolves.toEqual(category);

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      "/api/admin/categories",
      expect.objectContaining({ credentials: "include" }),
    );
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      "/api/admin/categories/category-id",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("uses the shared CSRF helper for writes and preserves the 204 delete contract", async () => {
    document.cookie = `${CSRF_COOKIE_NAME}=csrf-token; Path=/`;
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(201, category))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse(200, category))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(
      createCategory({ name: "Sofás", slug: "sofas" }),
    ).resolves.toEqual(category);
    await expect(deleteCategory("category-id")).resolves.toBeUndefined();
    await expect(
      updateAttributeDefinition("category-id", "material", {
        name: "Material",
        dataType: "Text",
        isFilterable: true,
      }),
    ).resolves.toEqual(category);
    await expect(
      removeAttributeDefinition("category-id", "material"),
    ).resolves.toBeUndefined();

    const firstWrite = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    expect(new Headers(firstWrite.headers).get(CSRF_HEADER_NAME)).toBe(
      "csrf-token",
    );
    expect(vi.mocked(fetch).mock.calls.map(([url]) => url)).toEqual([
      "/api/admin/categories",
      "/api/admin/categories/category-id",
      "/api/admin/categories/category-id/attributes/material",
      "/api/admin/categories/category-id/attributes/material",
    ]);
  });

  it("retries a backend 401 once through the existing shared refresh flow", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(401))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(jsonResponse(200, [category]));

    await expect(listCategories()).resolves.toEqual([category]);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      "/api/auth/refresh",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("uses the CSRF cookie rotated by refresh on the single write retry", async () => {
    document.cookie = `${CSRF_COOKIE_NAME}=old-csrf; Path=/`;
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(401))
      .mockImplementationOnce(async () => {
        document.cookie = `${CSRF_COOKIE_NAME}=new-csrf; Path=/`;
        return new Response(null, { status: 200 });
      })
      .mockResolvedValueOnce(jsonResponse(201, category));

    await expect(
      createCategory({ name: "Sofás", slug: "sofas" }),
    ).resolves.toEqual(category);

    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      "/api/auth/refresh",
      expect.objectContaining({ method: "POST" }),
    );
    const firstWrite = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    const retriedWrite = vi.mocked(fetch).mock.calls[2][1] as RequestInit;
    expect(new Headers(firstWrite.headers).get(CSRF_HEADER_NAME)).toBe(
      "old-csrf",
    );
    expect(new Headers(retriedWrite.headers).get(CSRF_HEADER_NAME)).toBe(
      "new-csrf",
    );
  });

  it("does not refresh or retry a CSRF 403 and preserves a conflict body", async () => {
    document.cookie = `${CSRF_COOKIE_NAME}=csrf-token; Path=/`;
    vi.mocked(fetch).mockResolvedValueOnce(
      jsonResponse(403, { error: { code: "CSRF_VALIDATION_FAILED" } }),
    );

    await expect(
      createCategory({ name: "Sofás" }),
    ).rejects.toMatchObject<ApiError>({
      status: 403,
      body: { error: { code: "CSRF_VALIDATION_FAILED" } },
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(
      categoryRequestMessage(
        new ApiError(403, undefined, {
          error: { code: "CSRF_VALIDATION_FAILED" },
        }),
      ),
    ).toContain("protección de la sesión");
    expect(categoryRequestMessage(new ApiError(403))).toContain("permiso");

    vi.mocked(fetch).mockResolvedValueOnce(
      jsonResponse(409, { error: "Category slug already exists." }),
    );
    await expect(
      createCategory({ name: "Sofás" }),
    ).rejects.toMatchObject<ApiError>({
      status: 409,
      body: { error: "Category slug already exists." },
    });
  });
});
