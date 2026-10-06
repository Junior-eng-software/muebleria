"use client";

import type { FilterValues } from "./catalog-filters";
import type { CatalogFilterDefinition } from "../../lib/catalog-types";

interface ActiveFiltersProps {
  filters: CatalogFilterDefinition[];
  values: FilterValues;
  onRemove: (key: string) => void;
  onClearAll: () => void;
}

export function ActiveFilters({
  filters,
  values,
  onRemove,
  onClearAll,
}: ActiveFiltersProps) {
  const activeEntries = Object.entries(values).filter(
    ([, v]) => v !== undefined && v !== "",
  );

  if (activeEntries.length === 0) return null;

  const labelFor = (key: string) =>
    filters.find((f) => f.key === key)?.name ?? key;

  const displayValue = (v: string | number | boolean | undefined) => {
    if (typeof v === "boolean") return v ? "Sí" : "No";
    return String(v);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-gray-500">Filtros activos:</span>
      {activeEntries.map(([key, val]) => (
        <span
          key={key}
          className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-800"
        >
          {labelFor(key)}: {displayValue(val)}
          <button
            type="button"
            onClick={() => onRemove(key)}
            className="ml-1 rounded-full p-0.5 text-gray-500 hover:text-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
            aria-label={`Quitar filtro ${labelFor(key)}`}
          >
            <svg
              className="h-3 w-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="rounded text-xs font-medium text-gray-600 underline hover:text-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
      >
        Limpiar filtros
      </button>
    </div>
  );
}
