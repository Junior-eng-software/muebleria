import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { catalogCategories, catalogProducts } from "../tests/catalog-fixtures";
import {
  buildCatalogQuery,
  CatalogApiError,
  getCatalogCategories,
  getCatalogProducts,
} from "./catalog-api";

describe("anonymous catalog client", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("uses URLSearchParams and preserves exact text and decimal values", () => {
    const query = buildCatalogQuery("mesas", {
      material: "Roble & Metal + Claro",
      ancho: "12345678901234567890.01",
      extensible: false,
      empty: "",
      missing: undefined,
    });
    expect(query.get("category")).toBe("mesas");
    expect(query.get("limit")).toBe("12");
    expect(query.get("filter.material")).toBe("Roble & Metal + Claro");
    expect(query.get("filter.ancho")).toBe("12345678901234567890.01");
    expect(query.get("filter.extensible")).toBe("false");
    expect(query.has("filter.empty")).toBe(false);
    expect(query.has("filter.missing")).toBe(false);
  });
  it.each([true, false, undefined])("maps Boolean %s canonically", (value) => {
    const query = buildCatalogQuery("mesas", { extensible: value });
    expect(query.get("filter.extensible")).toBe(
      value === undefined ? null : String(value),
    );
  });
  it("does not normalize comma decimals or lowercase text", () => {
    const query = buildCatalogQuery("mesas", {
      ancho: "12,5",
      material: "ROBLE",
    });
    expect(query.get("filter.ancho")).toBe("12,5");
    expect(query.get("filter.material")).toBe("ROBLE");
  });
  it("supports an explicit bounded limit", () => {
    expect(buildCatalogQuery("mesas", {}, 24).get("limit")).toBe("24");
  });
  it("never requests Products without Category", async () => {
    await expect(getCatalogProducts("")).rejects.toBeInstanceOf(
      CatalogApiError,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("decodes real categories with only real data types", async () => {
    fetchMock.mockResolvedValue(Response.json(catalogCategories));
    await expect(getCatalogCategories()).resolves.toEqual(catalogCategories);
  });
  it("reads one complete page without truncation or cursor requests", async () => {
    const items = Array.from({ length: 12 }, (_, id) => ({
      ...catalogProducts[0],
      id: String(id),
    }));
    fetchMock.mockResolvedValue(Response.json({ items, nextCursor: "opaque" }));
    await expect(getCatalogProducts("mesas")).resolves.toEqual({
      items,
      nextCursor: "opaque",
    });
    expect(fetchMock.mock.calls[0][0]).toBe(
      "/api/catalog/products?category=mesas&limit=12",
    );
  });
  it("uses only GET, omit credentials and no cookie/CSRF headers", async () => {
    fetchMock.mockResolvedValue(Response.json(catalogCategories));
    await getCatalogCategories();
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "GET",
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      headers: { Accept: "application/json" },
    });
    expect(fetchMock.mock.calls[0][1]?.headers).toEqual({
      Accept: "application/json",
    });
  });
  it.each([400, 401, 404, 500])(
    "maps HTTP %s without auth refresh or retry",
    async (status) => {
      fetchMock.mockResolvedValue(
        Response.json({ technical: "not displayed" }, { status }),
      );
      await expect(getCatalogProducts("mesas")).rejects.toMatchObject({
        status,
        message: "No se pudo cargar el catálogo.",
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );
  it("rejects unexpected DTOs safely", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        {
          ...catalogCategories[0],
          filters: [{ key: "bad", name: "Bad", dataType: "Enum" }],
        },
      ]),
    );
    await expect(getCatalogCategories()).rejects.toMatchObject({ status: 502 });
  });
  it("rejects invalid JSON safely", async () => {
    fetchMock.mockResolvedValue(new Response("not-json"));
    await expect(getCatalogCategories()).rejects.toMatchObject({ status: 502 });
  });
  it("passes AbortSignal and preserves abort", async () => {
    const controller = new AbortController();
    fetchMock.mockRejectedValue(new DOMException("aborted", "AbortError"));
    await expect(
      getCatalogProducts("mesas", {}, { signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock.mock.calls[0][1]?.signal).toBe(controller.signal);
  });
  it("includes opaque cursor only for append using URLSearchParams and identical filters/limit", async () => {
    const cursor = "opaque_+/=& ?";
    const filters = {
      material: "Roble & Metal",
      ancho: "12345678901234567890.01",
      extensible: false,
    };
    fetchMock.mockResolvedValue(
      Response.json({ items: catalogProducts, nextCursor: "next" }),
    );
    await getCatalogProducts("mesas", filters, { cursor, limit: 12 });
    const url = new URL(
      String(fetchMock.mock.calls[0][0]),
      "https://frontend.example.test",
    );
    expect(url.pathname).toBe("/api/catalog/products");
    expect([...url.searchParams]).toEqual([
      ...buildCatalogQuery("mesas", filters, 12, cursor),
    ]);
    expect(url.searchParams.get("cursor")).toBe(cursor);
    expect(url.searchParams.get("category")).toBe("mesas");
    expect(url.searchParams.get("limit")).toBe("12");
    expect(url.searchParams.get("filter.material")).toBe(filters.material);
    expect(url.searchParams.get("filter.ancho")).toBe(filters.ancho);
    expect(url.searchParams.get("filter.extensible")).toBe("false");
    for (const key of ["offset", "page", "count"])
      expect(url.searchParams.has(key)).toBe(false);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "GET",
      credentials: "omit",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it.each([400, 401, 404, 500])(
    "append HTTP %s propagates without refresh/retry",
    async (status) => {
      fetchMock.mockResolvedValue(new Response(null, { status }));
      await expect(
        getCatalogProducts("mesas", {}, { cursor: "opaque", limit: 12 }),
      ).rejects.toMatchObject({ status });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );
});
