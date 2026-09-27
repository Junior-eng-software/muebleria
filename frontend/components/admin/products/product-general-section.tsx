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
  onCategoryChange?: (newCategoryId: string, selectEl: HTMLSelectElement) => void;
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
          <label htmlFor="name" className="block text-sm font-medium text-gray-900 mb-1">
            Nombre del producto
          </label>
          <input
            id="name"
            name="name"
            type="text"
            defaultValue={initialData?.name}
            className="w-full border rounded-md p-2 focus:ring-2 focus:ring-black outline-none"
            aria-describedby="name-error"
          />
          <p id="name-error" className="text-red-500 text-sm min-h-[1.25rem] mt-1"></p>
        </div>

        <div>
          <label htmlFor="slug" className="block text-sm font-medium text-gray-900 mb-1">
            Slug
          </label>
          <input
            id="slug"
            name="slug"
            type="text"
            defaultValue={initialData?.slug}
            className="w-full border rounded-md p-2 focus:ring-2 focus:ring-black outline-none font-mono text-sm"
            aria-describedby="slug-help slug-error"
          />
          <p id="slug-help" className="text-gray-500 text-sm mt-1">
            Identificador único para la URL (ej. silla-madera-roble).
          </p>
          <p id="slug-error" className="text-red-500 text-sm min-h-[1.25rem]"></p>
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-900 mb-1">
            Descripción
          </label>
          <textarea
            id="description"
            name="description"
            defaultValue={initialData?.description}
            rows={4}
            className="w-full border rounded-md p-2 focus:ring-2 focus:ring-black outline-none resize-y"
            aria-describedby="description-error"
          />
          <p id="description-error" className="text-red-500 text-sm min-h-[1.25rem] mt-1"></p>
        </div>

        <div>
          <label htmlFor="categoryId" className="block text-sm font-medium text-gray-900 mb-1">
            Categoría
          </label>
          <select
            id="categoryId"
            name="categoryId"
            value={selectedCategoryId}
            onChange={(e) => onCategoryChange?.(e.target.value, e.target)}
            className="w-full border rounded-md p-2 focus:ring-2 focus:ring-black outline-none bg-white"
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
          <p id="category-error" className="text-red-500 text-sm min-h-[1.25rem] mt-1"></p>
        </div>
      </div>
    </section>
  );
}
