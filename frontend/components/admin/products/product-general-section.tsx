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
  initialData?: ProductGeneralData;
  categories: CategoryBasicInfo[];
  selectedCategoryId: string;
  onCategoryChange?: (
    newCategoryId: string,
    selectEl: HTMLSelectElement,
  ) => void;
}

export function ProductGeneralSection({
  initialData,
  categories,
  selectedCategoryId,
  onCategoryChange,
}: ProductGeneralSectionProps) {
  return (
    <section className="space-y-6">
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
            name="name"
            type="text"
            defaultValue={initialData?.name}
            className="w-full rounded-md border p-2 outline-none focus:ring-2 focus:ring-black"
            aria-describedby="name-error"
          />
          <p
            id="name-error"
            className="mt-1 min-h-[1.25rem] text-sm text-red-500"
          ></p>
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
            name="slug"
            type="text"
            defaultValue={initialData?.slug}
            className="w-full rounded-md border p-2 font-mono text-sm outline-none focus:ring-2 focus:ring-black"
            aria-describedby="slug-help slug-error"
          />
          <p id="slug-help" className="mt-1 text-sm text-gray-500">
            Identificador único para la URL (ej. silla-madera-roble).
          </p>
          <p
            id="slug-error"
            className="min-h-[1.25rem] text-sm text-red-500"
          ></p>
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
            name="description"
            defaultValue={initialData?.description}
            rows={4}
            className="w-full resize-y rounded-md border p-2 outline-none focus:ring-2 focus:ring-black"
            aria-describedby="description-error"
          />
          <p
            id="description-error"
            className="mt-1 min-h-[1.25rem] text-sm text-red-500"
          ></p>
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
          ></p>
        </div>
      </div>
    </section>
  );
}
