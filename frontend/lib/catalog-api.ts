import { z } from "zod";

import type {
  CatalogCategory,
  CatalogFilterValues,
  CatalogPageResponse,
} from "./catalog-types";

export const CATALOG_PAGE_SIZE = 12;

const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  filters: z.array(
    z.object({
      key: z.string(),
      name: z.string(),
      dataType: z.enum(["Text", "Number", "Boolean"]),
    }),
  ),
});
const pageSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      categoryId: z.string(),
      name: z.string(),
      slug: z.string(),
      description: z.string(),
      attributes: z.record(
        z.string(),
        z.union([z.string(), z.number(), z.boolean()]),
      ),
    }),
  ),
  nextCursor: z.string().nullable(),
});

export class CatalogApiError extends Error {
  constructor(public readonly status: number) {
    super("No se pudo cargar el catálogo.");
    this.name = "CatalogApiError";
  }
}

interface PublicRequestOptions {
  signal?: AbortSignal;
  limit?: number;
  cursor?: string;
  // Server initial rendering only. Interactive reads remain no-store.
  revalidate?: number;
  // Only the server supplies this; no NEXT_PUBLIC backend configuration.
  backendUrl?: string;
}

function endpoint(
  resource: "categories" | "products",
  backendUrl?: string,
): URL | string {
  return backendUrl
    ? new URL(`/api/v1/catalog/${resource}`, backendUrl)
    : `/api/catalog/${resource}`;
}

async function readPublicJson(
  url: URL | string,
  options: PublicRequestOptions,
): Promise<unknown> {
  const response = await fetch(url, {
    method: "GET",
    credentials: "omit",
    headers: { Accept: "application/json" },
    ...(options.revalidate === undefined
      ? { cache: "no-store" as const }
      : { next: { revalidate: options.revalidate } }),
    signal: options.signal,
    redirect: "error",
  });
  if (!response.ok) throw new CatalogApiError(response.status);
  try {
    return await response.json();
  } catch {
    throw new CatalogApiError(502);
  }
}

export async function getCatalogCategories(
  options: PublicRequestOptions = {},
): Promise<CatalogCategory[]> {
  const parsed = z
    .array(categorySchema)
    .safeParse(
      await readPublicJson(endpoint("categories", options.backendUrl), options),
    );
  if (!parsed.success) throw new CatalogApiError(502);
  return parsed.data;
}

export function buildCatalogQuery(
  category: string,
  filters: CatalogFilterValues = {},
  limit = CATALOG_PAGE_SIZE,
  cursor?: string,
): URLSearchParams {
  if (!category) throw new CatalogApiError(400);
  const query = new URLSearchParams({ category, limit: String(limit) });
  if (cursor !== undefined) query.set("cursor", cursor);
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "")
      query.set(`filter.${key}`, String(value));
  }
  return query;
}

export async function getCatalogProducts(
  category: string,
  filters: CatalogFilterValues = {},
  options: PublicRequestOptions = {},
): Promise<CatalogPageResponse> {
  const query = buildCatalogQuery(
    category,
    filters,
    options.limit,
    options.cursor,
  );
  const url = endpoint("products", options.backendUrl);
  // URLSearchParams handles every value; no manually concatenated query fields.
  const requestUrl = new URL(url, "http://catalog.local");
  requestUrl.search = query.toString();
  const parsed = pageSchema.safeParse(
    await readPublicJson(
      options.backendUrl ? requestUrl : requestUrl.pathname + requestUrl.search,
      options,
    ),
  );
  if (!parsed.success) throw new CatalogApiError(502);
  return parsed.data;
}
