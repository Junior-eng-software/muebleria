"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { listCategories, type Category } from "../../../lib/admin/categories";
import { productRequestMessage } from "../../../lib/admin/product-errors";
import {
  getProduct,
  listProductPhotos,
  type Product,
  type ProductPhoto,
} from "../../../lib/admin/products";
import { ProductForm } from "./product-form";

export function ProductEditorPage({ productId }: { productId?: string }) {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [product, setProduct] = useState<Product>();
  const [photos, setPhotos] = useState<ProductPhoto[]>([]);
  const [createdProductId, setCreatedProductId] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [categoryData, productData, photoData] = await Promise.all([
          listCategories(),
          productId ? getProduct(productId) : Promise.resolve(undefined),
          productId ? listProductPhotos(productId) : Promise.resolve([]),
        ]);
        if (active) {
          setCategories(categoryData);
          setProduct(productData);
          setPhotos(photoData);
        }
      } catch (requestError) {
        if (active) setError(productRequestMessage(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [productId]);

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">
          {productId || createdProductId ? "Editar producto" : "Nuevo producto"}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {productId || createdProductId
            ? "Actualiza la información del producto y sus fotografías."
            : "Completa la información general, selecciona una categoría para definir sus atributos y sube sus fotografías."}
        </p>
      </div>
      <div className="rounded-lg border bg-white p-6 shadow-sm">
        {loading ? (
          <p role="status">Cargando producto y categorías...</p>
        ) : error ? (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        ) : (
          <ProductForm
            key={productId ?? "new"}
            categories={categories}
            initialProduct={product}
            initialPhotos={photos}
            onCancel={() => router.push("/admin/products")}
            onPersisted={setCreatedProductId}
            onSaved={productId ? undefined : () => router.push("/admin/products")}
          />
        )}
      </div>
    </main>
  );
}
