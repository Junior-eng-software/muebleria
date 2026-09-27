"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ProductOverview,
  ProductTable,
} from "../../../../components/admin/products/product-table";
import { ProductDeleteDialog } from "../../../../components/admin/products/product-delete-dialog";
import { useToast, ToastContainer } from "../../../../components/ui/toast";

// Mock data
const mockProducts: ProductOverview[] = [
  {
    id: "1",
    slug: "silla-comedor-roble",
    name: "Silla de comedor de roble",
    categoryName: "Comedor",
    isActive: true,
  },
  {
    id: "2",
    slug: "sofa-3-cuerpos-cuero",
    name: "Sofá 3 cuerpos cuero negro",
    categoryName: "Sala",
    isActive: true,
  },
  {
    id: "3",
    slug: "mesa-centro-vidrio",
    name: "Mesa de centro de vidrio",
    categoryName: "Sala",
    isActive: false,
  },
];

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductOverview[]>(mockProducts);
  const [deletingProduct, setDeletingProduct] =
    useState<ProductOverview | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toasts, show, dismiss } = useToast();

  const [isLoading] = useState(false);
  const [error] = useState<string | null>(null);

  const handleDeleteConfirm = () => {
    if (!deletingProduct) return;
    setIsDeleting(true);

    // Simulate delete processing
    setTimeout(() => {
      setProducts((prev) => prev.filter((p) => p.id !== deletingProduct.id));
      show(
        "success",
        `Producto "${deletingProduct.name}" retirado del catálogo.`,
      );
      setDeletingProduct(null);
      setIsDeleting(false);
    }, 600);
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Productos</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gestiona el catálogo de productos y sus fotografías.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="whitespace-nowrap rounded bg-black px-4 py-2 text-center text-sm font-medium text-white hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
        >
          Nuevo producto
        </Link>
      </div>

      <ProductTable
        products={products}
        isLoading={isLoading}
        error={error}
        onDeleteClick={(product) => setDeletingProduct(product)}
      />

      <ProductDeleteDialog
        isOpen={deletingProduct !== null}
        productName={deletingProduct?.name || ""}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingProduct(null)}
        isDeleting={isDeleting}
      />

      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </main>
  );
}
