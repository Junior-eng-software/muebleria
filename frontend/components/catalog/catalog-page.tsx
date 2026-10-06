"use client";

import { useEffect, useRef, useState } from "react";

import {
  CATALOG_PAGE_SIZE,
  getCatalogCategories,
  getCatalogProducts,
} from "../../lib/catalog-api";
import type {
  CatalogCategory,
  CatalogFilterValues,
} from "../../lib/catalog-types";
import type { InitialCatalogData } from "../../lib/server/catalog";
import { ActiveFilters } from "./active-filters";
import { CatalogEmptyState } from "./catalog-empty-state";
import { CatalogErrorState } from "./catalog-error-state";
import { CatalogFilters } from "./catalog-filters";
import { CatalogGrid } from "./catalog-grid";
import { CatalogCardsSkeleton, CatalogSkeleton } from "./catalog-skeleton";
import { CategorySelector } from "./category-selector";
import { LoadMoreButton } from "./load-more-button";

interface CatalogDataset {
  slug: string;
  filters: CatalogFilterValues;
  generation: number;
  cursor: string | null;
}

export function CatalogPage({
  initialCategories,
  initialCategory,
  initialProducts,
  initialNextCursor,
  initialError,
}: InitialCatalogData) {
  const [categories, setCategories] = useState(initialCategories);
  const [category, setCategory] = useState(initialCategory);
  const [draft, setDraft] = useState<CatalogFilterValues>({});
  const [applied, setApplied] = useState<CatalogFilterValues>({});
  const [products, setProducts] = useState(initialProducts);
  const [nextCursor, setNextCursor] = useState(initialNextCursor);
  const [loading, setLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [appendError, setAppendError] = useState(false);
  const [error, setError] = useState(initialError);
  const sequence = useRef(0);
  const controller = useRef<AbortController>();
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const appendInFlight = useRef(false);
  const dataset = useRef<CatalogDataset | null>(
    initialCategory && !initialError
      ? {
          slug: initialCategory.slug,
          filters: {},
          generation: 0,
          cursor: initialNextCursor,
        }
      : null,
  );

  function invalidate() {
    sequence.current += 1;
    controller.current?.abort();
    clearTimeout(timer.current);
    dataset.current = null;
    appendInFlight.current = false;
    setIsLoadingMore(false);
    setAppendError(false);
    setNextCursor(null);
  }

  useEffect(() => {
    // Development StrictMode replays setup after cleanup with the same refs.
    // Adopt the current generation for the still-valid initial server data.
    if (dataset.current) {
      dataset.current = { ...dataset.current, generation: sequence.current };
    }
    return () => {
      sequence.current += 1;
      controller.current?.abort();
      clearTimeout(timer.current);
    };
  }, []);

  async function loadProducts(
    selected: CatalogCategory,
    filters: CatalogFilterValues,
  ) {
    invalidate();
    const current = sequence.current;
    const abort = new AbortController();
    controller.current = abort;
    setLoading(true);
    setError(undefined);
    setApplied({ ...filters });
    try {
      const page = await getCatalogProducts(selected.slug, filters, {
        signal: abort.signal,
        limit: CATALOG_PAGE_SIZE,
      });
      if (current !== sequence.current || abort.signal.aborted) return;
      setProducts(page.items);
      setNextCursor(page.nextCursor);
      dataset.current = {
        slug: selected.slug,
        filters: { ...filters },
        generation: current,
        cursor: page.nextCursor,
      };
    } catch (failure) {
      if (current !== sequence.current || abort.signal.aborted) return;
      if (failure instanceof Error && failure.name === "AbortError") return;
      setError("products");
    } finally {
      if (current === sequence.current && !abort.signal.aborted)
        setLoading(false);
    }
  }

  async function loadMore() {
    const currentDataset = dataset.current;
    if (
      !currentDataset ||
      currentDataset.cursor === null ||
      appendInFlight.current ||
      currentDataset.generation !== sequence.current
    )
      return;
    // A synchronous lock protects even multiple clicks before React commits.
    appendInFlight.current = true;
    const current = currentDataset.generation;
    const abort = new AbortController();
    controller.current = abort;
    setIsLoadingMore(true);
    setAppendError(false);
    try {
      const page = await getCatalogProducts(
        currentDataset.slug,
        currentDataset.filters,
        {
          signal: abort.signal,
          limit: CATALOG_PAGE_SIZE,
          cursor: currentDataset.cursor,
        },
      );
      if (current !== sequence.current || abort.signal.aborted) return;
      setProducts((previous) => [...previous, ...page.items]);
      setNextCursor(page.nextCursor);
      dataset.current = { ...currentDataset, cursor: page.nextCursor };
    } catch (failure) {
      if (current !== sequence.current || abort.signal.aborted) return;
      if (failure instanceof Error && failure.name === "AbortError") return;
      // Keep the same dataset and failed cursor for an exact retry.
      setAppendError(true);
    } finally {
      if (current === sequence.current && !abort.signal.aborted) {
        appendInFlight.current = false;
        setIsLoadingMore(false);
      }
    }
  }

  function changeCategory(id: string) {
    const selected = categories.find((item) => item.id === id);
    if (!selected || selected.id === category?.id) return;
    invalidate();
    setCategory(selected);
    setDraft({});
    setApplied({});
    void loadProducts(selected, {});
  }

  function changeFilter(key: string, value: string | boolean | undefined) {
    if (!category) return;
    invalidate();
    const filters = { ...draft, [key]: value };
    setDraft(filters);
    setError(undefined);
    setLoading(true);
    if (
      category.filters.find((item) => item.key === key)?.dataType === "Boolean"
    ) {
      void loadProducts(category, filters);
    } else {
      timer.current = setTimeout(() => {
        void loadProducts(category, filters);
      }, 350);
    }
  }

  function removeFilter(key: string) {
    if (!category) return;
    const filters = { ...draft };
    delete filters[key];
    setDraft(filters);
    void loadProducts(category, filters);
  }

  function clearFilters() {
    if (!category) return;
    setDraft({});
    void loadProducts(category, {});
  }

  async function retry() {
    if (error !== "categories") {
      if (category) void loadProducts(category, draft);
      return;
    }
    invalidate();
    const current = sequence.current;
    const abort = new AbortController();
    controller.current = abort;
    setLoading(true);
    setError(undefined);
    try {
      const result = await getCatalogCategories({ signal: abort.signal });
      if (current !== sequence.current || abort.signal.aborted) return;
      const selected = result[0] ?? null;
      setCategories(result);
      setCategory(selected);
      setDraft({});
      setApplied({});
      if (selected) {
        void loadProducts(selected, {});
      } else {
        setLoading(false);
      }
    } catch (failure) {
      if (failure instanceof Error && failure.name === "AbortError") return;
      if (current === sequence.current && !abort.signal.aborted) {
        setError("categories");
        setLoading(false);
      }
    }
  }

  const hasFilters = Object.values(applied).some(
    (value) => value !== undefined && value !== "",
  );
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Catálogo
        </h1>
        <p className="mt-2 text-base text-gray-600">
          Explora nuestra colección de muebles artesanales. Selecciona una
          categoría para descubrir piezas únicas.
        </p>
      </header>
      <div className="space-y-6">
        {categories.length > 0 && category && (
          <>
            <CategorySelector
              categories={categories}
              activeCategoryId={category.id}
              onChange={changeCategory}
            />
            <CatalogFilters
              filters={category.filters}
              values={draft}
              onChange={changeFilter}
            />
            <ActiveFilters
              filters={category.filters}
              values={applied}
              onRemove={removeFilter}
              onClearAll={clearFilters}
            />
          </>
        )}
        <div aria-live="polite" aria-busy={loading}>
          {loading ? (
            category ? (
              <CatalogCardsSkeleton />
            ) : (
              <CatalogSkeleton />
            )
          ) : error ? (
            <CatalogErrorState
              categories={error === "categories"}
              onRetry={() => {
                void retry();
              }}
            />
          ) : !category ? (
            <div className="rounded-lg border-2 border-dashed bg-gray-50/50 p-12 text-center">
              <h3 className="text-lg font-medium text-gray-900">
                No hay categorías disponibles.
              </h3>
            </div>
          ) : products.length === 0 ? (
            <CatalogEmptyState
              type={hasFilters ? "no-results" : "no-products"}
              onClearFilters={hasFilters ? clearFilters : undefined}
            />
          ) : (
            <>
              <CatalogGrid products={products} />
              <LoadMoreButton
                hasMore={nextCursor !== null}
                isLoading={isLoadingMore}
                error={appendError}
                onClick={() => {
                  void loadMore();
                }}
              />
            </>
          )}
        </div>
      </div>
    </main>
  );
}
