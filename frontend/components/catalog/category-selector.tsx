"use client";

import type { CatalogCategory } from "../../lib/catalog-types";

interface CategorySelectorProps {
  categories: CatalogCategory[];
  activeCategoryId: string;
  onChange: (categoryId: string) => void;
}

export function CategorySelector({
  categories,
  activeCategoryId,
  onChange,
}: CategorySelectorProps) {
  return (
    <div
      role="group"
      aria-label="Categorías del catálogo"
      className="flex flex-wrap gap-2"
    >
      {categories.map((cat) => {
        const isActive = cat.id === activeCategoryId;
        return (
          <button
            key={cat.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(cat.id)}
            className={`rounded-full px-5 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 ${
              isActive
                ? "bg-gray-900 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {cat.name}
          </button>
        );
      })}
    </div>
  );
}
