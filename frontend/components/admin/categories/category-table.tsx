import Link from "next/link";

export interface CategoryOverview {
  slug: string;
  name: string;
  attributeCount: number;
}

interface CategoryTableProps {
  categories: CategoryOverview[];
  onDeleteClick: (category: CategoryOverview) => void;
}

export function CategoryTable({ categories, onDeleteClick }: CategoryTableProps) {
  if (categories.length === 0) {
    return (
      <div className="text-center py-12 border-2 border-dashed rounded-lg text-gray-500">
        <p>No hay categorías creadas todavía.</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Vista para pantallas grandes (tabla) */}
      <div className="hidden md:block overflow-x-auto rounded border">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b">
              <th className="p-4 font-medium">Nombre</th>
              <th className="p-4 font-medium">Slug</th>
              <th className="p-4 font-medium">Atributos</th>
              <th className="p-4 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr key={category.slug} className="border-b last:border-0 hover:bg-gray-50">
                <td className="p-4 font-medium">{category.name}</td>
                <td className="p-4 text-gray-500">{category.slug}</td>
                <td className="p-4 text-gray-500">{category.attributeCount}</td>
                <td className="p-4 text-right space-x-3">
                  <Link 
                    href={`/admin/categories/${category.slug}`}
                    className="text-black hover:underline"
                  >
                    Editar / Atributos
                  </Link>
                  <button 
                    type="button" 
                    onClick={() => onDeleteClick(category)}
                    className="text-red-600 hover:underline"
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Vista para pantallas pequeñas (cards) */}
      <div className="md:hidden space-y-4">
        {categories.map((category) => (
          <div key={category.slug} className="border rounded p-4 space-y-3">
            <div>
              <div className="font-medium">{category.name}</div>
              <div className="text-sm text-gray-500">Slug: {category.slug}</div>
              <div className="text-sm text-gray-500">Atributos: {category.attributeCount}</div>
            </div>
            <div className="flex gap-3 pt-3 border-t">
              <Link 
                href={`/admin/categories/${category.slug}`}
                className="flex-1 text-center py-2 bg-gray-100 rounded text-sm font-medium hover:bg-gray-200"
              >
                Editar / Atributos
              </Link>
              <button 
                type="button" 
                onClick={() => onDeleteClick(category)}
                className="flex-1 text-center py-2 bg-red-50 text-red-600 rounded text-sm font-medium hover:bg-red-100"
              >
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
