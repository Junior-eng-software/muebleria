"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ProductOverview,
  ProductTable,
} from "../../../../components/admin/products/product-table";
import { ProductDeleteDialog } from "../../../../components/admin/products/product-delete-dialog";
import { useToast } from "../../../../components/ui/toast";
import { listCategories } from "../../../../lib/admin/categories";
import { productRequestMessage } from "../../../../lib/admin/product-errors";
import { deleteProduct, listProducts } from "../../../../lib/admin/products";

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductOverview[]>([]);
  const [deletingProduct, setDeletingProduct] =
    useState<ProductOverview | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();
  const { show } = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([listProducts(), listCategories()])
      .then(([result, categories]) => {
        if (!active) return;
        const names = new Map(
          categories.map((category) => [category.id, category.name]),
        );
        setProducts(
          result.map((product) => ({
            id: product.id,
            slug: product.slug,
            name: product.name,
            categoryName:
              names.get(product.categoryId) ?? "Categoría no disponible",
            isActive: true,
          })),
        );
      })
      .catch((requestError: unknown) => {
        if (active) setError(productRequestMessage(requestError));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDeleteConfirm = async () => {
    if (!deletingProduct || isDeleting) return;
    const target = deletingProduct;
    setIsDeleting(true);
    setDeleteError(undefined);
    try {
      await deleteProduct(target.id);
      setProducts((prev) => prev.filter((product) => product.id !== target.id));
      show("success", `Producto "${target.name}" retirado del catálogo.`);
      setDeletingProduct(null);
    } catch (requestError) {
      setDeleteError(productRequestMessage(requestError));
    } finally {
      setIsDeleting(false);
    }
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
        onDeleteClick={(product) => {
          setDeleteError(undefined);
          setDeletingProduct(product);
        }}
      />

      <ProductDeleteDialog
        isOpen={deletingProduct !== null}
        productName={deletingProduct?.name || ""}
        onConfirm={() => {
          void handleDeleteConfirm();
        }}
        onCancel={() => {
          if (!isDeleting) setDeletingProduct(null);
        }}
        isDeleting={isDeleting}
        error={deleteError}
      />
    </main>
  );
}
