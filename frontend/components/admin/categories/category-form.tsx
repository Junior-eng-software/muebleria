import Link from "next/link";
import { FormEvent } from "react";

export interface CategoryFormData {
  name: string;
  slug: string;
}

interface CategoryFormProps {
  initialData?: CategoryFormData;
  onSubmit: (data: CategoryFormData) => void;
  onCancelHref: string;
  isSubmitting?: boolean;
}

export function CategoryForm({ initialData, onSubmit, onCancelHref, isSubmitting }: CategoryFormProps) {
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    onSubmit({
      name: formData.get("name") as string,
      slug: formData.get("slug") as string,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-lg" noValidate>
      <div className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium mb-1">Nombre de la categoría</label>
          <input
            id="name"
            name="name"
            type="text"
            defaultValue={initialData?.name}
            className="w-full border rounded p-2 focus:ring-2 focus:ring-black outline-none"
            aria-describedby="name-error"
          />
          {/* Espacio para error visual */}
          <p id="name-error" className="text-red-500 text-sm min-h-[1.25rem] mt-1"></p>
        </div>

        <div>
          <label htmlFor="slug" className="block text-sm font-medium mb-1">Slug</label>
          <input
            id="slug"
            name="slug"
            type="text"
            defaultValue={initialData?.slug}
            className="w-full border rounded p-2 focus:ring-2 focus:ring-black outline-none"
            aria-describedby="slug-error slug-help"
          />
          <p id="slug-help" className="text-gray-500 text-sm mt-1">Debe ser único, en minúsculas y sin espacios (ej. &quot;sillas-de-oficina&quot;).</p>
          <p id="slug-error" className="text-red-500 text-sm min-h-[1.25rem]"></p>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Link 
          href={onCancelHref}
          className="px-4 py-2 border rounded hover:bg-gray-50"
        >
          Cancelar
        </Link>
        <button 
          type="submit" 
          disabled={isSubmitting}
          className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800 disabled:opacity-50"
        >
          {isSubmitting ? "Guardando..." : "Guardar categoría"}
        </button>
      </div>
    </form>
  );
}
