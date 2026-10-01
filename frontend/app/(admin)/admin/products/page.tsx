"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ProductOverview,
  ProductTable,
} from "../../../../components/admin/products/product-table";
import { ProductDeleteDialog } from "../../../../components/admin/products/product-delete-dialog";
import { EmptyState } from "../../../../components/ui/empty-state";
import { useToast } from "../../../../components/ui/toast";
import { ApiError } from "../../../../lib/api";
import { categoryRequestMessage } from "../../../../lib/admin/category-errors";
import {
  listCategories,
  type Category,
} from "../../../../lib/admin/categories";
import { productRequestMessage } from "../../../../lib/admin/product-errors";
import { deleteProduct, listProducts } from "../../../../lib/admin/products";

export default function ProductsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string>();
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [products, setProducts] = useState<ProductOverview[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState<string>();
  const requestSequence = useRef(0);
  const [deletingProduct, setDeletingProduct] =
    useState<ProductOverview | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();
  const { show } = useToast();

  useEffect(() => {
    let active = true;

    void listCategories()
      .then((result) => {
        if (active) setCategories(result);
      })
      .catch((requestError: unknown) => {
        if (active) setCategoriesError(categoryRequestMessage(requestError));
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });

    return () => {
      active = false;
      requestSequence.current += 1;
    };
  }, []);

  function handleCategoryChange(categoryId: string) {
    const requestId = ++requestSequence.current;
    setSelectedCategoryId(categoryId);
    setProducts([]);
    setProductsError(undefined);
    setDeletingProduct(null);
    setDeleteError(undefined);

    if (!categoryId) {
      setProductsLoading(false);
      return;
    }

    const categoryName =
      categories.find((category) => category.id === categoryId)?.name ?? "";
    setProductsLoading(true);
    void listProducts(categoryId)
      .then((result) => {
        if (requestId !== requestSequence.current) return;
        setProducts(
          result.map((product) => ({
            id: product.id,
            slug: product.slug,
            name: product.name,
            categoryName,
            isActive: true,
          })),
        );
      })
      .catch((requestError: unknown) => {
        if (requestId !== requestSequence.current) return;
        setProducts([]);
        if (requestError instanceof ApiError && requestError.status === 404) {
          setSelectedCategoryId("");
          setProductsError("La categoría ya no está disponible.");
        } else {
          setProductsError(productRequestMessage(requestError));
        }
      })
      .finally(() => {
        if (requestId === requestSequence.current) setProductsLoading(false);
      });
  }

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

      {categoriesLoading ? (
        <p role="status" className="text-sm text-gray-500">
          Cargando categorías...
        </p>
      ) : categoriesError ? (
        <div
          role="alert"
          className="rounded border border-red-200 bg-red-50 p-4 text-red-600"
        >
          {categoriesError}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState
          title="No hay categorías activas disponibles"
          description="Crea una categoría antes de consultar sus productos."
        />
      ) : (
        <>
          <div className="max-w-sm">
            <label
              htmlFor="product-category-filter"
              className="mb-1 block text-sm font-medium text-gray-900"
            >
              Categoría
            </label>
            <select
              id="product-category-filter"
              value={selectedCategoryId}
              onChange={(event) => handleCategoryChange(event.target.value)}
              disabled={isDeleting}
              className="w-full rounded-md border bg-white p-2 outline-none focus:ring-2 focus:ring-black disabled:opacity-50"
            >
              <option value="">Selecciona una categoría</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          {productsError && (
            <div role="alert">
              <ProductTable
                products={[]}
                error={productsError}
                onDeleteClick={setDeletingProduct}
              />
            </div>
          )}
          {!selectedCategoryId ? (
            <EmptyState
              title="Selecciona una categoría para ver productos"
              description="Elige una categoría para consultar sus productos activos."
            />
          ) : !productsError && productsLoading ? (
            <div role="status" aria-label="Cargando productos">
              <ProductTable
                products={[]}
                isLoading
                onDeleteClick={setDeletingProduct}
              />
            </div>
          ) : !productsError && products.length === 0 ? (
            <EmptyState
              title="No hay productos activos en esta categoría"
              description="Puedes crear un producto para esta categoría."
            />
          ) : !productsError ? (
            <ProductTable
              products={products}
              onDeleteClick={(product) => {
                setDeleteError(undefined);
                setDeletingProduct(product);
              }}
            />
          ) : null}
        </>
      )}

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
