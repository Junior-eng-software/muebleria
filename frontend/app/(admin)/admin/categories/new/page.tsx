"use client";

import { useState } from "react";

import {
  CategoryForm,
  CategoryFormData,
} from "../../../../../components/admin/categories/category-form";
import {
  categoryRequestMessage,
  validationFieldErrors,
} from "../../../../../lib/admin/category-errors";
import { createCategory } from "../../../../../lib/admin/categories";

export default function NewCategoryPage() {
  const [requestError, setRequestError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(data: CategoryFormData) {
    setRequestError(undefined);
    setFieldErrors({});

    try {
      const category = await createCategory({
        name: data.name,
        slug: data.slug || null,
      });
      return {
        saved: { name: category.name, slug: category.slug },
        redirectTo: `/admin/categories/${category.id}`,
      };
    } catch (error) {
      setFieldErrors(validationFieldErrors(error));
      setRequestError(categoryRequestMessage(error));
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Nueva categoría</h1>
        <p className="mt-1 text-sm text-gray-500">
          Crea una nueva categoría. Los atributos se podrán gestionar después de
          guardarla.
        </p>
      </div>

      <div className="rounded border bg-white p-6 shadow-sm">
        <CategoryForm
          onSubmit={handleSubmit}
          onCancelHref="/admin/categories"
          requestError={requestError}
          fieldErrors={fieldErrors}
        />
      </div>
    </main>
  );
}
