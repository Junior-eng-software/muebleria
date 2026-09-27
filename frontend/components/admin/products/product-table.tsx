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

export function ProductTable({ products, isLoading, error, onDeleteClick }: ProductTableProps) {
  if (error) {
    return (
      <div className="bg-red-50 text-red-600 p-4 rounded border border-red-200">
        <p className="font-medium">Error al cargar productos</p>
        <p className="text-sm mt-1">{error}</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-16 bg-gray-100 animate-pulse rounded border"></div>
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
            className="inline-flex px-4 py-2 bg-black text-white rounded text-sm font-medium hover:bg-gray-800"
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
      <div className="hidden md:block overflow-x-auto rounded border">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b">
              <th className="p-4 font-medium">Nombre</th>
              <th className="p-4 font-medium">Categoría</th>
              <th className="p-4 font-medium">Slug</th>
              <th className="p-4 font-medium">Estado</th>
              <th className="p-4 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="p-4 font-medium">{product.name}</td>
                <td className="p-4 text-gray-600">{product.categoryName}</td>
                <td className="p-4 text-gray-500 font-mono text-sm">{product.slug}</td>
                <td className="p-4">
                  {product.isActive ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                      Activo
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                      Inactivo
                    </span>
                  )}
                </td>
                <td className="p-4 text-right space-x-4">
                  <Link 
                    href={`/admin/products/${product.slug}`}
                    className="text-black hover:underline focus:outline-none focus:ring-2 focus:ring-black rounded px-1"
                  >
                    Editar
                  </Link>
                  <button 
                    type="button" 
                    onClick={() => onDeleteClick(product)}
                    className="text-red-600 hover:underline focus:outline-none focus:ring-2 focus:ring-red-600 rounded px-1"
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
      <div className="md:hidden space-y-4">
        {products.map((product) => (
          <div key={product.id} className="border rounded p-4 space-y-3 bg-white">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-medium text-lg">{product.name}</div>
                <div className="text-sm text-gray-600 mt-1">{product.categoryName}</div>
                <div className="text-xs text-gray-500 font-mono mt-1">{product.slug}</div>
              </div>
              <div>
                {product.isActive ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                    Activo
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                    Inactivo
                  </span>
                )}
              </div>
            </div>
            <div className="flex gap-3 pt-3 border-t">
              <Link 
                href={`/admin/products/${product.slug}`}
                className="flex-1 text-center py-2 bg-gray-100 rounded text-sm font-medium hover:bg-gray-200"
              >
                Editar
              </Link>
              <button 
                type="button" 
                onClick={() => onDeleteClick(product)}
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
