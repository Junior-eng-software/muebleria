interface CatalogEmptyStateProps {
  type: "no-products" | "no-results";
  onClearFilters?: () => void;
}

export function CatalogEmptyState({
  type,
  onClearFilters,
}: CatalogEmptyStateProps) {
  if (type === "no-products") {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed bg-gray-50/50 p-12 text-center">
        <svg
          className="mb-4 h-12 w-12 text-gray-300"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
          />
        </svg>
        <h3 className="text-lg font-medium text-gray-900">
          Sin productos en esta categoría
        </h3>
        <p className="mt-1 max-w-sm text-sm text-gray-500">
          No hay productos disponibles en esta categoría.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed bg-gray-50/50 p-12 text-center">
      <svg
        className="mb-4 h-12 w-12 text-gray-300"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="1"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
        />
      </svg>
      <h3 className="text-lg font-medium text-gray-900">
        Sin resultados para estos filtros
      </h3>
      <p className="mt-1 max-w-sm text-sm text-gray-500">
        No se encontraron productos que coincidan con los filtros seleccionados.
        Prueba ajustando tu búsqueda.
      </p>
      {onClearFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-4 rounded-full bg-gray-900 px-5 py-2 text-sm font-medium text-white hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2"
        >
          Limpiar filtros
        </button>
      )}
    </div>
  );
}
