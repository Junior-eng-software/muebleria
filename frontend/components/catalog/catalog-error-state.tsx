interface CatalogErrorStateProps {
  onRetry: () => void;
  categories?: boolean;
}

export function CatalogErrorState({
  onRetry,
  categories = false,
}: CatalogErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50 p-12 text-center">
      <svg
        className="mb-4 h-12 w-12 text-red-400"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="1"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
        />
      </svg>
      <h3 className="text-lg font-medium text-red-900">
        {categories
          ? "Error al cargar categorías"
          : "Error al cargar productos"}
      </h3>
      <p className="mt-1 max-w-sm text-sm text-red-700">
        Ocurrió un problema al obtener{" "}
        {categories ? "las categorías" : "los productos"}. Por favor, intenta de
        nuevo.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-full bg-red-600 px-5 py-2 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2"
      >
        Reintentar
      </button>
    </div>
  );
}
