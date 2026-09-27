import Link from "next/link";
import { EmptyState } from "../../ui/empty-state";

export interface ProductOverview {
  id: string;
  slug: string;
  name: string;
  categoryName: string;
  isActive: boolean;
}

interface ProductTableProps {
  products: ProductOverview[];
  isLoading?: boolean;
  error?: string | null;
  onDeleteClick: (product: ProductOverview) => void;
}

export function ProductTable({
  products,
  isLoading,
  error,
  onDeleteClick,
}: ProductTableProps) {
  if (error) {
    return (
      <div className="rounded border border-red-200 bg-red-50 p-4 text-red-600">
        <p className="font-medium">Error al cargar productos</p>
        <p className="mt-1 text-sm">{error}</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="h-16 animate-pulse rounded border bg-gray-100"
          ></div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <EmptyState
        title="No hay productos"
        description="Aún no se han agregado productos al catálogo."
        action={
          <Link
            href="/admin/products/new"
            className="inline-flex rounded bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Crear el primer producto
          </Link>
        }
      />
    );
  }

  return (
    <div className="w-full">
      {/* Desktop view */}
      <div className="hidden overflow-x-auto rounded border md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-4 font-medium">Nombre</th>
              <th className="p-4 font-medium">Categoría</th>
              <th className="p-4 font-medium">Slug</th>
              <th className="p-4 font-medium">Estado</th>
              <th className="p-4 text-right font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr
                key={product.id}
                className="border-b last:border-0 hover:bg-gray-50"
              >
                <td className="p-4 font-medium">{product.name}</td>
                <td className="p-4 text-gray-600">{product.categoryName}</td>
                <td className="p-4 font-mono text-sm text-gray-500">
                  {product.slug}
                </td>
                <td className="p-4">
                  {product.isActive ? (
                    <span className="inline-flex items-center rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                      Activo
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-800">
                      Inactivo
                    </span>
                  )}
                </td>
                <td className="space-x-4 p-4 text-right">
                  <Link
                    href={`/admin/products/${product.id}`}
                    className="rounded px-1 text-black hover:underline focus:outline-none focus:ring-2 focus:ring-black"
                  >
                    Editar
                  </Link>
                  <button
                    type="button"
                    onClick={() => onDeleteClick(product)}
                    className="rounded px-1 text-red-600 hover:underline focus:outline-none focus:ring-2 focus:ring-red-600"
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile view */}
      <div className="space-y-4 md:hidden">
        {products.map((product) => (
          <div
            key={product.id}
            className="space-y-3 rounded border bg-white p-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="text-lg font-medium">{product.name}</div>
                <div className="mt-1 text-sm text-gray-600">
                  {product.categoryName}
                </div>
                <div className="mt-1 font-mono text-xs text-gray-500">
                  {product.slug}
                </div>
              </div>
              <div>
                {product.isActive ? (
                  <span className="inline-flex items-center rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                    Activo
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-800">
                    Inactivo
                  </span>
                )}
              </div>
            </div>
            <div className="flex gap-3 border-t pt-3">
              <Link
                href={`/admin/products/${product.id}`}
                className="flex-1 rounded bg-gray-100 py-2 text-center text-sm font-medium hover:bg-gray-200"
              >
                Editar
              </Link>
              <button
                type="button"
                onClick={() => onDeleteClick(product)}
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
