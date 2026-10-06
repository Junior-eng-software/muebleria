"use client";

import type {
  CatalogFilterDefinition,
  CatalogFilterValues,
} from "../../lib/catalog-types";

export type FilterValues = CatalogFilterValues;

interface CatalogFiltersProps {
  filters: CatalogFilterDefinition[];
  values: FilterValues;
  onChange: (key: string, value: string | boolean | undefined) => void;
}

export function CatalogFilters({
  filters,
  values,
  onChange,
}: CatalogFiltersProps) {
  if (filters.length === 0) return null;
  return (
    <fieldset className="space-y-4">
      <legend className="text-sm font-semibold text-gray-900">Filtros</legend>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filters.map((filter) => (
          <div key={filter.key}>
            {filter.dataType === "Boolean" ? (
              <div>
                <span className="mb-1 block text-sm font-medium text-gray-700">
                  {filter.name}
                </span>
                <div
                  className="inline-flex rounded border border-gray-300"
                  role="group"
                  aria-label={filter.name}
                >
                  {(
                    [
                      { label: "Todos", value: undefined },
                      { label: "Sí", value: true },
                      { label: "No", value: false },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.label}
                      type="button"
                      aria-pressed={values[filter.key] === option.value}
                      onClick={() => onChange(filter.key, option.value)}
                      className={`px-3 py-1.5 text-sm font-medium transition-colors first:rounded-l last:rounded-r focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-1 ${values[filter.key] === option.value ? "bg-gray-900 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <label className="block text-sm">
                <span
                  id={`catalog-label-${filter.key}`}
                  className="mb-1 block font-medium text-gray-700"
                >
                  {filter.name}
                </span>
                <input
                  type="text"
                  aria-labelledby={`catalog-label-${filter.key}`}
                  inputMode={
                    filter.dataType === "Number" ? "decimal" : undefined
                  }
                  value={
                    typeof values[filter.key] === "string"
                      ? (values[filter.key] as string)
                      : ""
                  }
                  onChange={(event) =>
                    onChange(filter.key, event.target.value || undefined)
                  }
                  placeholder={
                    filter.dataType === "Number"
                      ? "Valor exacto"
                      : "Valor exacto de texto"
                  }
                  aria-describedby={
                    filter.dataType === "Number"
                      ? `catalog-number-${filter.key}`
                      : undefined
                  }
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
                />
                {filter.dataType === "Number" && (
                  <span
                    id={`catalog-number-${filter.key}`}
                    className="mt-1 block text-xs text-gray-500"
                  >
                    Usa punto decimal, por ejemplo 12.5.
                  </span>
                )}
              </label>
            )}
          </div>
        ))}
      </div>
    </fieldset>
  );
}
