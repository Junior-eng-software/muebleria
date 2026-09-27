"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ProductForm } from "../../../../../components/admin/products/product-form";
import { CategoryBasicInfo } from "../../../../../components/admin/products/product-general-section";
import { AttributeDefinition } from "../../../../../components/admin/products/product-attributes-section";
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

export default function NewProductPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toasts, show, dismiss } = useToast();

  const handleSubmit = (formData: FormData) => {
    setIsSubmitting(true);
    // Mock save logic
    console.log("Mock create product", Object.fromEntries(formData.entries()));

    setTimeout(() => {
      setIsSubmitting(false);
      show("success", "Producto creado correctamente.");
    }, 1000);
  };

  const handleCancel = () => {
    router.push("/admin/products");
  };

  return (
    <main className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Nuevo producto</h1>
        <p className="text-gray-500 text-sm mt-1">
          Completa la información general, selecciona una categoría para definir sus atributos y
          sube sus fotografías.
        </p>
      </div>

      <div className="bg-white border rounded-lg p-6 shadow-sm">
        <ProductForm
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
