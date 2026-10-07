import {
  CatalogApiError,
  getCatalogCategories,
  getCatalogProducts,
  getCatalogProductDetail,
} from "../catalog-api";
import type {
  CatalogCategory,
  CatalogProduct,
  CatalogProductDetail,
} from "../catalog-types";

export type CatalogDetailResult =
  | { status: "success"; product: CatalogProductDetail }
  | { status: "not-found"; reason: "invalid-slug" | "missing-product" }
  | { status: "error" };

export async function loadCatalogProductDetail(
  slug: string,
): Promise<CatalogDetailResult> {
  try {
    const product = await getCatalogProductDetail(slug, {
      backendUrl: backendUrl(),
      revalidate: 300,
      signal: AbortSignal.timeout(10_000),
    });
    return { status: "success", product };
  } catch (failure) {
    if (
      failure instanceof CatalogApiError &&
      (failure.status === 400 || failure.status === 404)
    ) {
      return {
        status: "not-found",
        reason: failure.status === 400 ? "invalid-slug" : "missing-product",
      };
    }
    return { status: "error" };
  }
}

function backendUrl(): string {
  const configured = process.env.BACKEND_API_URL;
  if (!configured) throw new Error("Public catalog backend is not configured.");
  const url = new URL(configured);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  ) {
    throw new Error("Invalid public catalog backend configuration.");
  }
  return url.href;
}

export interface InitialCatalogData {
  initialCategories: CatalogCategory[];
  initialCategory: CatalogCategory | null;
  initialProducts: CatalogProduct[];
  initialNextCursor: string | null;
  initialError?: "categories" | "products";
}

export async function loadInitialCatalog(): Promise<InitialCatalogData> {
  const data: InitialCatalogData = {
    initialCategories: [],
    initialCategory: null,
    initialProducts: [],
    initialNextCursor: null,
  };
  try {
    data.initialCategories = await getCatalogCategories({
      backendUrl: backendUrl(),
      revalidate: 300,
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return { ...data, initialError: "categories" };
  }
  data.initialCategory = data.initialCategories[0] ?? null;
  if (!data.initialCategory) return data;
  try {
    const page = await getCatalogProducts(
      data.initialCategory.slug,
      {},
      {
        backendUrl: backendUrl(),
        revalidate: 300,
        signal: AbortSignal.timeout(10_000),
      },
    );
    return {
      ...data,
      initialProducts: page.items,
      initialNextCursor: page.nextCursor,
    };
  } catch {
    return { ...data, initialError: "products" };
  }
}

/** Two fixed anonymous GET resources, never the authenticated admin proxy. */
export async function proxyPublicCatalog(
  request: Request,
  resource: "categories" | "products",
): Promise<Response> {
  const query = new URL(request.url).searchParams;
  const seen = new Set<string>();
  for (const [key] of query) {
    if (
      resource === "categories" ||
      seen.has(key) ||
      (key !== "category" &&
        key !== "limit" &&
        key !== "cursor" &&
        !key.startsWith("filter."))
    ) {
      return Response.json(
        { error: "Consulta de catálogo no válida." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    seen.add(key);
  }
  try {
    const url = new URL(`/api/v1/catalog/${resource}`, backendUrl());
    url.search = query.toString();
    const upstream = await fetch(url, {
      method: "GET",
      credentials: "omit",
      cache: "no-store",
      headers: { Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]),
    });
    const headers = {
      "Cache-Control": "no-store",
      "Content-Type": "application/json",
    };
    if (!upstream.ok) {
      return Response.json(
        { error: "No se pudo cargar el catálogo." },
        { status: upstream.status, headers },
      );
    }
    return Response.json(await upstream.json(), { status: 200, headers });
  } catch {
    return Response.json(
      { error: "No se pudo cargar el catálogo." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
