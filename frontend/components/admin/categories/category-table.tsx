import Link from "next/link";

export interface CategoryOverview {
  id: string;
  slug: string;
  name: string;
  attributeCount: number;
}

interface CategoryTableProps {
  categories: CategoryOverview[];
  onDeleteClick: (category: CategoryOverview) => void;
}

export function CategoryTable({
  categories,
  onDeleteClick,
}: CategoryTableProps) {
  if (categories.length === 0) {
    return (
      <div className="rounded-lg border-2 border-dashed py-12 text-center text-gray-500">
        <p>No hay categorías creadas todavía.</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Vista para pantallas grandes (tabla) */}
      <div className="hidden overflow-x-auto rounded border md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-4 font-medium">Nombre</th>
              <th className="p-4 font-medium">Slug</th>
              <th className="p-4 font-medium">Atributos</th>
              <th className="p-4 text-right font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr
                key={category.id}
                className="border-b last:border-0 hover:bg-gray-50"
              >
                <td className="p-4 font-medium">{category.name}</td>
                <td className="p-4 text-gray-500">{category.slug}</td>
                <td className="p-4 text-gray-500">{category.attributeCount}</td>
                <td className="space-x-3 p-4 text-right">
                  <Link
                    href={`/admin/categories/${category.id}`}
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
      <div className="space-y-4 md:hidden">
        {categories.map((category) => (
          <div key={category.id} className="space-y-3 rounded border p-4">
            <div>
              <div className="font-medium">{category.name}</div>
              <div className="text-sm text-gray-500">Slug: {category.slug}</div>
              <div className="text-sm text-gray-500">
                Atributos: {category.attributeCount}
              </div>
            </div>
            <div className="flex gap-3 border-t pt-3">
              <Link
                href={`/admin/categories/${category.id}`}
                className="flex-1 rounded bg-gray-100 py-2 text-center text-sm font-medium hover:bg-gray-200"
              >
                Editar / Atributos
              </Link>
              <button
                type="button"
                onClick={() => onDeleteClick(category)}
                className="flex-1 rounded bg-red-50 py-2 text-center text-sm font-medium text-red-600 hover:bg-red-100"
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
