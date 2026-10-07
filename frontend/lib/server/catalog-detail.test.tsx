import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  productDetailA,
  productDetailC,
} from "../../tests/product-detail-fixtures";
import { loadCatalogProductDetail } from "./catalog";
import ProductDetailRoute, {
  revalidate,
  dynamicParams,
  generateStaticParams,
} from "../../app/(public)/catalogo/[slug]/page";
import Loading from "../../app/(public)/catalogo/[slug]/loading";
import NotFound from "../../app/(public)/catalogo/[slug]/not-found";
import ErrorBoundary from "../../app/(public)/catalogo/[slug]/error";
import { ProductGallery } from "../../components/catalog/product-gallery";
import { ProductCard } from "../../components/catalog/product-card";

const { refresh, notFound } = vi.hoisted(() => ({
  refresh: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
  notFound,
}));

describe("server detail integration without admin/auth or Category label lookups", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("BACKEND_API_URL", "https://backend.example.test");
    fetchMock.mockReset();
    refresh.mockClear();
    notFound.mockClear();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("fetches only public detail directly with ISR 300 and renders real data", async () => {
    fetchMock.mockResolvedValue(
      Response.json({
        ...productDetailA,
        attributes: {
          non_filterable_key: "Shown too",
          number: 12.5,
          enabled: true,
          disabled: false,
        },
      }),
    );
    render(await ProductDetailRoute({ params: { slug: productDetailA.slug } }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      productDetailA.name,
    );
    expect(screen.getByText(/Base de hierro forjado/)).toHaveClass(
      "whitespace-pre-line",
    );
    for (const text of ["Non filterable key", "Shown too", "12.5", "Sí", "No"])
      expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getAllByRole("img")[0]).toHaveAttribute(
      "src",
      productDetailA.photos[0].url,
    );
    expect(
      screen.getByRole("button", { name: /Consultar por WhatsApp/ }),
    ).toBeDisabled();
    expect(screen.getByRole("link", { name: "Catálogo" })).toHaveAttribute(
      "href",
      "/catalogo",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      `https://backend.example.test/api/v1/catalog/products/${productDetailA.slug}`,
    );
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "GET",
      credentials: "omit",
      next: { revalidate: 300 },
      headers: { Accept: "application/json" },
    });
    expect(fetchMock.mock.calls[0][1]).not.toHaveProperty("cache");
  });

  it("generates no slugs at build time and permits on-demand ISR", () => {
    expect(revalidate).toBe(300);
    expect(dynamicParams).toBe(true);
    expect(generateStaticParams()).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [400, "invalid-slug"],
    [404, "missing-product"],
  ] as const)(
    "distinguishes HTTP %s safely and uses the approved NotFound UI",
    async (status, reason) => {
      fetchMock.mockImplementation(async () => new Response(null, { status }));
      expect(await loadCatalogProductDetail("Mesa Roble")).toEqual({
        status: "not-found",
        reason,
      });
      await expect(
        ProductDetailRoute({ params: { slug: "Mesa Roble" } }),
      ).rejects.toThrow("NEXT_NOT_FOUND");
      render(<NotFound />);
      expect(screen.getByText("Producto no encontrado.")).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Volver al catálogo" }),
      ).toHaveAttribute("href", "/catalogo");
      expect(
        screen.queryByText(/ValidationProblem|400|404/),
      ).not.toBeInTheDocument();
    },
  );

  it.each([500, 502, 503])(
    "HTTP %s throws a safe failed render instead of caching fallback",
    async (status) => {
      fetchMock.mockResolvedValue(
        new Response("private diagnostic", { status }),
      );
      await expect(
        ProductDetailRoute({ params: { slug: productDetailA.slug } }),
      ).rejects.toThrow("No pudimos cargar este producto.");
      expect(notFound).not.toHaveBeenCalled();
    },
  );
  it.each([
    new Error("private host/stack"),
    new DOMException("private timeout", "TimeoutError"),
    new DOMException("private abort", "AbortError"),
  ])("network failure yields only a safe error result", async (failure) => {
    fetchMock.mockRejectedValue(failure);
    expect(await loadCatalogProductDetail(productDetailA.slug)).toEqual({
      status: "error",
    });
  });
  it("malformed upstream DTO is error, not empty/not-found", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ ...productDetailA, photos: null }),
    );
    expect(await loadCatalogProductDetail(productDetailA.slug)).toEqual({
      status: "error",
    });
  });
  it.each([
    "",
    "http://user:password@backend.example.test",
    "ftp://backend.example.test",
  ])(
    "missing/unsafe backend config does not perform a fetch",
    async (value) => {
      vi.stubEnv("BACKEND_API_URL", value);
      expect(await loadCatalogProductDetail(productDetailA.slug)).toEqual({
        status: "error",
      });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );
  it("real Retry refreshes the server route and resets the error boundary", async () => {
    const reset = vi.fn();
    render(<ErrorBoundary reset={reset} />);
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(refresh).toHaveBeenCalledOnce();
    expect(reset).toHaveBeenCalledOnce();
    cleanup();
    fetchMock.mockResolvedValue(Response.json(productDetailA));
    render(await ProductDetailRoute({ params: { slug: productDetailA.slug } }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      productDetailA.name,
    );
  });
  it("route Loading uses the existing approved skeleton", () => {
    render(<Loading />);
    expect(screen.getByLabelText("Cargando producto")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });
  it("real product without photos retains all approved content and CTA", async () => {
    fetchMock.mockResolvedValue(Response.json(productDetailC));
    render(await ProductDetailRoute({ params: { slug: productDetailC.slug } }));
    expect(screen.getByTestId("gallery-empty")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      productDetailC.name,
    );
    expect(
      screen.getByRole("button", { name: /Consultar por WhatsApp/ }),
    ).toBeDisabled();
  });
  it("gallery preserves response order even when SortOrder values are out of order", () => {
    const photos = [...productDetailA.photos].reverse();
    render(<ProductGallery photos={photos} productName="Real product" />);
    expect(screen.getAllByRole("img")[0]).toHaveAttribute("src", photos[0].url);
    expect(screen.getAllByRole("button")[0]).toHaveAttribute(
      "aria-label",
      "Ver Detalle del acabado",
    );
  });
  it("refresh with fewer photos cannot read an out-of-range selection", () => {
    const view = render(
      <ProductGallery
        photos={productDetailA.photos}
        productName="Real product"
      />,
    );
    fireEvent.click(screen.getAllByRole("button")[3]);
    view.rerender(
      <ProductGallery
        photos={[productDetailA.photos[0]]}
        productName="Real product"
      />,
    );
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      productDetailA.photos[0].url,
    );
    view.rerender(<ProductGallery photos={[]} productName="Real product" />);
    expect(screen.getByTestId("gallery-empty")).toBeInTheDocument();
  });
  it("ProductCard uses slug link with no query, photo loading or new payload", () => {
    render(<ProductCard product={productDetailA} />);
    expect(screen.getByRole("link", { name: "Ver producto" })).toHaveAttribute(
      "href",
      `/catalogo/${productDetailA.slug}`,
    );
    expect(screen.queryByText("Detalle próximamente")).not.toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
