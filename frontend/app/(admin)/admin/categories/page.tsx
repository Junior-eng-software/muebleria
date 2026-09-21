"use client";

import Link from "next/link";
import { useState } from "react";
import { CategoryOverview, CategoryTable } from "../../../../components/admin/categories/category-table";
import { CategoryDeleteDialog } from "../../../../components/admin/categories/category-delete-dialog";

// Mock data
const mockCategories: CategoryOverview[] = [
  { slug: "sillas", name: "Sillas de comedor", attributeCount: 3 },
  { slug: "sofas", name: "Sofás y Sillones", attributeCount: 2 },
  { slug: "mesas", name: "Mesas", attributeCount: 0 },
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryOverview[]>(mockCategories);
  const [deletingCategory, setDeletingCategory] = useState<CategoryOverview | null>(null);

  // States para loading y error visual
  const [isLoading] = useState(false);
  const [error] = useState<string | null>(null);

  if (isLoading) {
    return (
      <main className="p-6 max-w-5xl mx-auto space-y-6">
        <h1 className="text-2xl font-semibold">Categorías</h1>
        <p className="text-gray-500">Cargando categorías...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="p-6 max-w-5xl mx-auto space-y-6">
        <h1 className="text-2xl font-semibold">Categorías</h1>
        <div className="bg-red-50 text-red-600 p-4 rounded border border-red-200">
          Error: {error}
        </div>
      </main>
    );
  }

  return (
    <main className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Categorías</h1>
          <p className="text-gray-500 text-sm mt-1">
            Gestiona las categorías de productos y sus atributos dinámicos.
          </p>
        </div>
        <Link 
          href="/admin/categories/new"
          className="bg-black text-white px-4 py-2 rounded text-sm font-medium hover:bg-gray-800 text-center whitespace-nowrap"
        >
          Nueva categoría
        </Link>
      </div>

      <CategoryTable 
        categories={categories} 
        onDeleteClick={(cat) => setDeletingCategory(cat)} 
      />

      <CategoryDeleteDialog
        isOpen={deletingCategory !== null}
        categoryName={deletingCategory?.name || ""}
        onConfirm={() => {
          if (deletingCategory) {
            setCategories(categories.filter(c => c.slug !== deletingCategory.slug));
            setDeletingCategory(null);
          }
        }}
        onCancel={() => setDeletingCategory(null)}
      />
    </main>
  );
}
