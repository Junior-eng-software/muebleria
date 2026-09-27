"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ProductForm } from "../../../../../components/admin/products/product-form";
import {
  CategoryBasicInfo,
  ProductGeneralData,
} from "../../../../../components/admin/products/product-general-section";
import {
  AttributeDefinition,
  ProductAttributeValue,
} from "../../../../../components/admin/products/product-attributes-section";
import { ProductPhotoData } from "../../../../../components/admin/products/product-photo-card";
import { useToast, ToastContainer } from "../../../../../components/ui/toast";

// Mock data
const mockCategories: CategoryBasicInfo[] = [
  { id: "c1", name: "Dormitorio" },
  { id: "c2", name: "Sala" },
  { id: "c3", name: "Comedor" },
];

const mockAttributesDef: Record<string, AttributeDefinition[]> = {
  c1: [{ key: "material", name: "Material", dataType: "Text" }],
  c2: [
    { key: "material", name: "Material", dataType: "Text" },
    { key: "tapizado", name: "Es tapizado", dataType: "Boolean" },
  ],
  c3: [
    { key: "material", name: "Material", dataType: "Text" },
    { key: "ancho", name: "Ancho (cm)", dataType: "Number" },
  ],
};

const mockProductGeneral: ProductGeneralData = {
  name: "Sofá 3 cuerpos cuero negro",
  slug: "sofa-3-cuerpos-cuero",
  description: "Elegante sofá de cuero legítimo...",
  categoryId: "c2",
};

const mockProductAttributes: ProductAttributeValue[] = [
  { key: "material", value: "Cuero" },
  { key: "tapizado", value: "true" },
];

const mockProductPhotos: ProductPhotoData[] = [
  {
    id: "p1",
    secureUrl: "https://via.placeholder.com/400x400.png?text=Frontal",
    partLabel: "Frontal",
    sortOrder: 0,
    state: "ready",
  },
  {
    id: "p2",
    secureUrl: "https://via.placeholder.com/400x400.png?text=Lateral",
    partLabel: "Lateral",
    sortOrder: 1,
    state: "ready",
  },
];

export default function EditProductPage({
  params,
}: {
  params: { productId: string };
}) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toasts, show, dismiss } = useToast();

  const handleSubmit = (formData: FormData) => {
    setIsSubmitting(true);
    // Mock update logic
    console.log(
      "Mock update product",
      params.productId,
      Object.fromEntries(formData.entries()),
    );

    setTimeout(() => {
      setIsSubmitting(false);
      show("success", "Producto guardado correctamente.");
    }, 1000);
  };

  const handleCancel = () => {
    router.push("/admin/products");
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">
          Editar producto
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Actualiza la información del producto y sus fotografías.
        </p>
      </div>

      <div className="rounded-lg border bg-white p-6 shadow-sm">
        <ProductForm
          initialData={{
            general: mockProductGeneral,
            attributes: mockProductAttributes,
            photos: mockProductPhotos,
          }}
          categories={mockCategories}
          allAttributesDefs={mockAttributesDef}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          isSubmitting={isSubmitting}
        />
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </main>
  );
}
