import { beforeEach, describe, expect, it, vi } from "vitest";

import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "../csrf-constants";
import { deleteProductPhoto, listProducts } from "./products";

const categoryId = "11111111-1111-4111-8111-111111111111";
const filteredPath = `/api/admin/products?categoryId=${categoryId}`;

function reply(status: number, body: unknown = {}) {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Product administration client", () => {
  beforeEach(() => {
    document.cookie = `${CSRF_COOKIE_NAME}=; Max-Age=0; Path=/`;
    vi.stubGlobal("fetch", vi.fn());
  });

  it("requires a category and returns an empty filtered collection without GET CSRF", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(reply(200, []));

    await expect(listProducts(categoryId)).resolves.toEqual([]);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(filteredPath, {
      credentials: "include",
      cache: "no-store",
    });
  });

  it.each(["", " "])("does not request Products with an empty category: %j", async (value) => {
    await expect(listProducts(value)).rejects.toMatchObject({ status: 400 });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("requires categoryId at compile time and guards accidental omission at runtime", async () => {
    // @ts-expect-error The administrative listing requires categoryId.
    await expect(listProducts()).rejects.toMatchObject({ status: 400 });
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([400, 404])("preserves list HTTP %i without refresh", async (status) => {
    vi.mocked(fetch).mockResolvedValueOnce(reply(status));
    await expect(listProducts(categoryId)).rejects.toMatchObject({ status });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("keeps the same category on the single retry after session refresh", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(reply(401))
      .mockResolvedValueOnce(reply(200))
      .mockResolvedValueOnce(reply(200, []));

    await expect(listProducts(categoryId)).resolves.toEqual([]);
    expect(vi.mocked(fetch).mock.calls.map(([url]) => url)).toEqual([
      filteredPath, "/api/auth/refresh", filteredPath,
    ]);
    expect(fetch).toHaveBeenNthCalledWith(2, "/api/auth/refresh", {
      method: "POST", credentials: "include", cache: "no-store",
    });
  });

  it("stops after failed refresh without requesting any unfiltered list", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(reply(401)).mockResolvedValueOnce(reply(401));
    await expect(listProducts(categoryId)).rejects.toMatchObject({ status: 401 });
    expect(vi.mocked(fetch).mock.calls.map(([url]) => url)).toEqual([
      filteredPath, "/api/auth/refresh",
    ]);
  });

  it("does not loop when the filtered retry still returns 401", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(reply(401))
      .mockResolvedValueOnce(reply(200))
      .mockResolvedValueOnce(reply(401));
    await expect(listProducts(categoryId)).rejects.toMatchObject({ status: 401 });
    expect(vi.mocked(fetch).mock.calls.map(([url]) => url)).toEqual([
      filteredPath, "/api/auth/refresh", filteredPath,
    ]);
  });

  it("sends a CSRF-protected DELETE without body or Content-Type", async () => {
    document.cookie = `${CSRF_COOKIE_NAME}=test-csrf; Path=/`;
    vi.mocked(fetch).mockResolvedValueOnce(reply(204));
    await deleteProductPhoto("product-id", "photo-id");

    expect(fetch).toHaveBeenCalledWith(
      "/api/admin/products/product-id/photos/photo-id",
      expect.objectContaining({ method: "DELETE", credentials: "include" }),
    );
    const init = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    expect(init.body).toBeUndefined();
    expect(new Headers(init.headers).has("content-type")).toBe(false);
    expect(new Headers(init.headers).get(CSRF_HEADER_NAME)).toBe("test-csrf");
  });
});
