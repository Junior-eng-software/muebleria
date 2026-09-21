"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { CategoryDeleteDialog } from "../../../../components/admin/categories/category-delete-dialog";
import {
  CategoryOverview,
  CategoryTable,
} from "../../../../components/admin/categories/category-table";
import { categoryRequestMessage } from "../../../../lib/admin/category-errors";
import {
  deleteCategory,
  listCategories,
} from "../../../../lib/admin/categories";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryOverview[]>([]);
  const [deletingCategory, setDeletingCategory] =
    useState<CategoryOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [deleteError, setDeleteError] = useState<string>();
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    void listCategories()
      .then((result) => {
        if (active) {
          setCategories(
            result.map((category) => ({
              id: category.id,
              name: category.name,
              slug: category.slug,
              attributeCount: category.attributes.length,
            })),
          );
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(categoryRequestMessage(requestError));
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  function closeDeleteDialog() {
    if (!isDeleting) {
      setDeletingCategory(null);
      setDeleteError(undefined);
    }
  }

  async function handleDelete() {
    if (!deletingCategory || isDeleting) {
      return;
    }

    setDeleteError(undefined);
    setIsDeleting(true);

    try {
      await deleteCategory(deletingCategory.id);
      setCategories((current) =>
        current.filter((category) => category.id !== deletingCategory.id),
      );
      setDeletingCategory(null);
    } catch (requestError) {
      setDeleteError(categoryRequestMessage(requestError));
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-5xl space-y-6 p-6">
        <h1 className="text-2xl font-semibold">Categorías</h1>
        <p className="text-gray-500">Cargando categorías...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-5xl space-y-6 p-6">
        <h1 className="text-2xl font-semibold">Categorías</h1>
        <div
          role="alert"
          className="rounded border border-red-200 bg-red-50 p-4 text-red-600"
        >
          {error}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">Categorías</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gestiona las categorías de productos y sus atributos dinámicos.
          </p>
        </div>
        <Link
          href="/admin/categories/new"
          className="whitespace-nowrap rounded bg-black px-4 py-2 text-center text-sm font-medium text-white hover:bg-gray-800"
        >
          Nueva categoría
        </Link>
      </div>

      <CategoryTable
        categories={categories}
        onDeleteClick={(category) => {
          setDeleteError(undefined);
          setDeletingCategory(category);
        }}
      />

      <CategoryDeleteDialog
        isOpen={deletingCategory !== null}
        categoryName={deletingCategory?.name ?? ""}
        onConfirm={handleDelete}
        onCancel={closeDeleteDialog}
        isDeleting={isDeleting}
        error={deleteError}
      />
    </main>
  );
}
