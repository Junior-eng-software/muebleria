import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  catalogCategories,
  catalogProducts,
} from "../../tests/catalog-fixtures";
import { GET as categoriesGET } from "../../app/api/catalog/categories/route";
import { GET as productsGET } from "../../app/api/catalog/products/route";
import CatalogoRoute, { revalidate } from "../../app/(public)/catalogo/page";
import { loadInitialCatalog } from "./catalog";

describe("server public catalog transport", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    vi.stubEnv("BACKEND_API_URL", "https://backend.example.test");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  const page = { items: catalogProducts, nextCursor: null };

  it("initial Categories and Products both revalidate after 300s without no-store or credentials", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(catalogCategories))
      .mockResolvedValueOnce(Response.json(page));
    await loadInitialCatalog();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const [, options] of fetchMock.mock.calls) {
      expect(options).toMatchObject({
        method: "GET",
        credentials: "omit",
        next: { revalidate: 300 },
      });
      expect(options).not.toHaveProperty("cache");
      expect(options?.headers).toEqual({ Accept: "application/json" });
    }
  });

  it("bounds the initial fallback to 300s even when configuration fails before fetch", async () => {
    vi.stubEnv("BACKEND_API_URL", "");
    expect(revalidate).toBe(300);
    expect(await loadInitialCatalog()).toMatchObject({
      initialError: "categories",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([categoriesGET, productsGET])(
    "interactive GET keeps no-store independently from initial ISR",
    async (handler) => {
      fetchMock.mockResolvedValue(Response.json(page));
      const response = await handler(
        new Request("https://frontend.example.test/api/catalog/products"),
      );
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(fetchMock.mock.calls[0][1]).toMatchObject({
        method: "GET",
        credentials: "omit",
        cache: "no-store",
      });
      expect(fetchMock.mock.calls[0][1]).not.toHaveProperty("next");
    },
  );

  it("loads Categories, first Category and first page server-side", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(catalogCategories))
      .mockResolvedValueOnce(Response.json(page));
    expect(await loadInitialCatalog()).toEqual({
      initialCategories: catalogCategories,
      initialCategory: catalogCategories[0],
      initialProducts: catalogProducts,
      initialNextCursor: null,
    });
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "https://backend.example.test/api/v1/catalog/categories",
    );
    expect(String(fetchMock.mock.calls[1][0])).toBe(
      "https://backend.example.test/api/v1/catalog/products?category=mesas&limit=12",
    );
  });
  it("renders the Server Component with serialized real data", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(catalogCategories))
      .mockResolvedValueOnce(Response.json(page));
    const rendered = await CatalogoRoute();
    expect(rendered.props.initialCategory).toEqual(catalogCategories[0]);
    expect(rendered.props.initialProducts).toEqual(catalogProducts);
  });
  it("does not load Products when no Categories exist", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    expect(await loadInitialCatalog()).toMatchObject({
      initialCategories: [],
      initialCategory: null,
      initialProducts: [],
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("distinguishes Category failure from an empty catalog", async () => {
    fetchMock.mockRejectedValue(new Error("private diagnostic"));
    expect(await loadInitialCatalog()).toMatchObject({
      initialError: "categories",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("preserves Categories and selected Category when Products fail", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(catalogCategories))
      .mockResolvedValueOnce(new Response(null, { status: 400 }));
    expect(await loadInitialCatalog()).toMatchObject({
      initialCategories: catalogCategories,
      initialCategory: catalogCategories[0],
      initialError: "products",
    });
  });
  it("omits incoming auth headers and outgoing cookies", async () => {
    fetchMock.mockResolvedValue(
      Response.json(page, {
        headers: { "Set-Cookie": "synthetic=test", "X-Private": "test" },
      }),
    );
    const response = await productsGET(
      new Request(
        "https://frontend.example.test/api/catalog/products?category=mesas&filter.material=Roble%26Metal",
        {
          headers: {
            Cookie: "synthetic=test",
            Authorization: "synthetic-test",
            "X-CSRF-Token": "synthetic",
          },
        },
      ),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(page);
    expect(response.headers.has("set-cookie")).toBe(false);
    expect(response.headers.has("x-private")).toBe(false);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      credentials: "omit",
      method: "GET",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    expect(fetchMock.mock.calls[0][1]?.headers).toEqual({
      Accept: "application/json",
    });
    expect(
      new URL(String(fetchMock.mock.calls[0][0])).searchParams.get(
        "filter.material",
      ),
    ).toBe("Roble&Metal");
  });
  it.each([400, 401, 404, 500])(
    "preserves HTTP %s without forwarding diagnostics/refresh",
    async (status) => {
      fetchMock.mockResolvedValue(
        Response.json({ diagnostic: "technical upstream detail" }, { status }),
      );
      const response = await productsGET(
        new Request(
          "https://frontend.example.test/api/catalog/products?category=mesas",
        ),
      );
      expect(response.status).toBe(status);
      expect(await response.text()).not.toContain("technical upstream detail");
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );
  it.each([
    "cursor=one&cursor=two",
    "offset=0",
    "page=2",
    "count=true",
    "category=mesas&category=sillas",
    "filter.material=a&filter.material=b",
    "backendUrl=https://other.test",
  ])("rejects unsupported/duplicate query %s", async (query) => {
    const response = await productsGET(
      new Request(
        `https://frontend.example.test/api/catalog/products?${query}`,
      ),
    );
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("forwards the exact opaque cursor, filters, Category and limit with no-store", async () => {
    const cursor = "opaque_+/=& ?";
    const query = new URLSearchParams({
      category: "mesas",
      limit: "12",
      cursor,
      "filter.material": "ROBLE",
      "filter.ancho": "12345678901234567890.01",
      "filter.extensible": "false",
    });
    fetchMock.mockResolvedValue(Response.json(page));
    const url = new URL("https://frontend.example.test/api/catalog/products");
    url.search = query.toString();
    expect((await productsGET(new Request(url))).status).toBe(200);
    const forwarded = new URL(String(fetchMock.mock.calls[0][0]));
    expect(forwarded.pathname).toBe("/api/v1/catalog/products");
    expect([...forwarded.searchParams]).toEqual([...query]);
    expect(forwarded.searchParams.get("cursor")).toBe(cursor);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "GET",
      credentials: "omit",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    expect(fetchMock.mock.calls[0][1]).not.toHaveProperty("next");
  });
  it("exposes only the fixed Categories resource", async () => {
    fetchMock.mockResolvedValue(Response.json(catalogCategories));
    const response = await categoriesGET(
      new Request("https://frontend.example.test/api/catalog/categories"),
    );
    expect(await response.json()).toEqual(catalogCategories);
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "https://backend.example.test/api/v1/catalog/categories",
    );
  });
  it("returns safe 502 for network failure", async () => {
    fetchMock.mockRejectedValue(new Error("internal host diagnostic"));
    const response = await categoriesGET(
      new Request("https://frontend.example.test/api/catalog/categories"),
    );
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("internal host diagnostic");
  });
  it("handles absent backend configuration safely without a request", async () => {
    vi.stubEnv("BACKEND_API_URL", "");
    expect(await loadInitialCatalog()).toMatchObject({
      initialError: "categories",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
