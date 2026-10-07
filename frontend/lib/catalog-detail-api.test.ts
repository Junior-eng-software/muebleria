import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  productDetailA,
  productDetailB,
  productDetailC,
} from "../tests/product-detail-fixtures";
import { getCatalogProductDetail } from "./catalog-api";

describe("public product detail transport and schema", () => {
  const fetchMock = vi.fn<typeof fetch>();
  const options = { backendUrl: "https://backend.example.test" };
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each([productDetailA, productDetailB, productDetailC])(
    "accepts exact public DTO $slug, including nullable labels and empty photos",
    async (product) => {
      fetchMock.mockResolvedValue(Response.json(product));
      expect(await getCatalogProductDetail(product.slug, options)).toEqual(
        product,
      );
    },
  );

  it("encodes slug as one exact segment without lowercasing, cookies or no-store", async () => {
    fetchMock.mockResolvedValue(Response.json(productDetailA));
    const signal = new AbortController().signal;
    await getCatalogProductDetail("Mesa & Roble/Claro?x", {
      ...options,
      signal,
    });
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "https://backend.example.test/api/v1/catalog/products/Mesa%20%26%20Roble%2FClaro%3Fx",
    );
    expect(fetchMock.mock.calls[0][1]).toEqual({
      method: "GET",
      credentials: "omit",
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
      redirect: "error",
      signal,
    });
    expect(fetchMock.mock.calls[0][1]).not.toHaveProperty("cache");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(["", ".", ".."])(
    "rejects unresolvable slug %s without normalizing to another URL",
    async (slug) => {
      await expect(
        getCatalogProductDetail(slug, options),
      ).rejects.toMatchObject({ status: 400 });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("uses a timeout signal by default", async () => {
    fetchMock.mockResolvedValue(Response.json(productDetailA));
    await getCatalogProductDetail(productDetailA.slug, options);
    expect(fetchMock.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });

  const invalid = [
    { ...productDetailA, id: null },
    { ...productDetailA, categoryId: 1 },
    { ...productDetailA, name: "" },
    { ...productDetailA, slug: "Mesa Roble" },
    { ...productDetailA, description: null },
    { ...productDetailA, attributes: { nested: {} } },
    { ...productDetailA, photos: null },
    { ...productDetailA, publicId: "private" },
    ...[
      { id: "" },
      { url: "not-a-url" },
      { url: "http://res.cloudinary.com/demo/a.jpg" },
      { url: "https://elsewhere.example.test/a.jpg" },
      { url: "https://res.cloudinary.com.evil.test/a.jpg" },
      { url: "https://user:password@res.cloudinary.com/a.jpg" },
      { partLabel: 10 },
      { partLabel: undefined },
      { sortOrder: -1 },
      { sortOrder: 0.5 },
      { sortOrder: "0" },
      { publicId: "private" },
      { productId: "private" },
      { isDeleted: false },
    ].map((change) => ({
      ...productDetailA,
      photos: [{ ...productDetailA.photos[0], ...change }],
    })),
  ];
  it.each(invalid.map((payload, index) => ({ payload, index })))(
    "rejects malformed/unsafe DTO case $index as 502",
    async ({ payload }) => {
      fetchMock.mockResolvedValue(Response.json(payload));
      await expect(
        getCatalogProductDetail(productDetailA.slug, options),
      ).rejects.toMatchObject({ status: 502 });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it("rejects invalid JSON as 502", async () => {
    fetchMock.mockResolvedValue(new Response("not-json"));
    await expect(
      getCatalogProductDetail(productDetailA.slug, options),
    ).rejects.toMatchObject({ status: 502 });
  });
  it.each([400, 401, 404, 500, 503])(
    "preserves HTTP %s without refresh/retry",
    async (status) => {
      fetchMock.mockResolvedValue(new Response(null, { status }));
      await expect(
        getCatalogProductDetail(productDetailA.slug, options),
      ).rejects.toMatchObject({ status });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );
  it("preserves AbortError for the server helper", async () => {
    fetchMock.mockRejectedValue(new DOMException("aborted", "AbortError"));
    await expect(
      getCatalogProductDetail(productDetailA.slug, options),
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});
