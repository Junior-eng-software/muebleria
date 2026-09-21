"use client";

import { useRouter } from "next/navigation";
import { CategoryForm, CategoryFormData } from "../../../../../components/admin/categories/category-form";

export default function NewCategoryPage() {
  const router = useRouter();

  const handleSubmit = (data: CategoryFormData) => {
    // Mock save, then redirect to edit page to manage attributes
    console.log("Mock save category", data);
    router.push(`/admin/categories/${data.slug}`);
  };

  return (
    <main className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Nueva categoría</h1>
        <p className="text-gray-500 text-sm mt-1">
          Crea una nueva categoría. Los atributos se podrán gestionar después de guardarla.
        </p>
      </div>

      <div className="bg-white border rounded p-6 shadow-sm">
        <CategoryForm 
          onSubmit={handleSubmit}
          onCancelHref="/admin/categories"
        />
      </div>
    </main>
  );
}
