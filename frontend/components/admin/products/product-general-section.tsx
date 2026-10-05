import type { FieldErrors, UseFormRegister } from "react-hook-form";
import type { ProductFormValues } from "../../../lib/admin/product-schema";

export interface CategoryBasicInfo {
  id: string;
  name: string;
}

export interface ProductGeneralData {
  name: string;
  slug: string;
  description: string;
  categoryId: string;
}

interface ProductGeneralSectionProps {
  categories: CategoryBasicInfo[];
  selectedCategoryId: string;
  register: UseFormRegister<ProductFormValues>;
  errors: FieldErrors<ProductFormValues>;
  onCategoryChange?: (
    newCategoryId: string,
    selectEl: HTMLSelectElement,
  ) => void;
}

export function ProductGeneralSection({
  categories,
  selectedCategoryId,
  register,
  errors,
  onCategoryChange,
}: ProductGeneralSectionProps) {
  return (
    <section className="space-y-6">
      <h2 className="border-b pb-2 text-lg font-medium text-gray-900">
        Información general
      </h2>
      <div className="space-y-4">
        <div>
          <label
            htmlFor="name"
            className="mb-1 block text-sm font-medium text-gray-900"
          >
            Nombre del producto
          </label>
          <input
            id="name"
            type="text"
            {...register("name")}
            aria-invalid={Boolean(errors.name)}
            className="w-full rounded-md border p-2 outline-none focus:ring-2 focus:ring-black"
            aria-describedby="name-error"
          />
          <p
            id="name-error"
            className="mt-1 min-h-[1.25rem] text-sm text-red-500"
          >
            {errors.name?.message}
          </p>
        </div>

        <div>
          <label
            htmlFor="slug"
            className="mb-1 block text-sm font-medium text-gray-900"
          >
            Slug
          </label>
          <input
            id="slug"
            type="text"
            {...register("slug")}
            aria-invalid={Boolean(errors.slug)}
            className="w-full rounded-md border p-2 font-mono text-sm outline-none focus:ring-2 focus:ring-black"
            aria-describedby="slug-help slug-error"
          />
          <p id="slug-help" className="mt-1 text-sm text-gray-500">
            Identificador único para la URL (ej. silla-madera-roble).
          </p>
          <p id="slug-error" className="min-h-[1.25rem] text-sm text-red-500">
            {errors.slug?.message}
          </p>
        </div>

        <div>
          <label
            htmlFor="description"
            className="mb-1 block text-sm font-medium text-gray-900"
          >
            Descripción
          </label>
          <textarea
            id="description"
            {...register("description")}
            aria-invalid={Boolean(errors.description)}
            rows={4}
            className="w-full resize-y rounded-md border p-2 outline-none focus:ring-2 focus:ring-black"
            aria-describedby="description-error"
          />
          <p
            id="description-error"
            className="mt-1 min-h-[1.25rem] text-sm text-red-500"
          >
            {errors.description?.message}
          </p>
        </div>

        <div>
          <label
            htmlFor="categoryId"
            className="mb-1 block text-sm font-medium text-gray-900"
          >
            Categoría
          </label>
          <select
            id="categoryId"
            name="categoryId"
            value={selectedCategoryId}
            onChange={(e) => onCategoryChange?.(e.target.value, e.target)}
            aria-invalid={Boolean(errors.categoryId)}
            className="w-full rounded-md border bg-white p-2 outline-none focus:ring-2 focus:ring-black"
            aria-describedby="category-error"
          >
            <option value="" disabled>
              Seleccione una categoría
            </option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <p
            id="category-error"
            className="mt-1 min-h-[1.25rem] text-sm text-red-500"
          >
            {errors.categoryId?.message}
          </p>
        </div>
      </div>
    </section>
  );
}
