"use client";

import { useState } from "react";

interface LoadMoreButtonProps {
  hasMore: boolean;
  isLoading: boolean;
  error: boolean;
  onClick: () => void;
}

export function LoadMoreButton({
  hasMore,
  isLoading,
  error,
  onClick,
}: LoadMoreButtonProps) {
  const [requested, setRequested] = useState(false);
  // Retain the button node after the last append so focus is not lost.
  if (!hasMore && !requested) {
    return (
      <p className="py-8 text-center text-sm text-gray-500">
        Has visto todos los productos de esta categoría.
      </p>
    );
  }
  return (
    <div
      className="flex flex-col items-center justify-center py-8"
      aria-busy={isLoading}
    >
      {error && (
        <p
          id="catalog-pagination-error"
          role="alert"
          className="mb-3 text-sm text-red-700"
        >
          No pudimos cargar más productos.
        </p>
      )}
      <button
        type="button"
        disabled={isLoading || !hasMore}
        aria-describedby={error ? "catalog-pagination-error" : undefined}
        onClick={() => {
          setRequested(true);
          onClick();
        }}
        className="rounded-full border border-gray-300 bg-white px-8 py-2.5 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 disabled:opacity-50"
      >
        {isLoading ? "Cargando…" : error ? "Reintentar" : "Cargar más"}
      </button>
      {!hasMore && (
        <p className="mt-2 text-sm text-gray-500">
          Has visto todos los productos de esta categoría.
        </p>
      )}
    </div>
  );
}
