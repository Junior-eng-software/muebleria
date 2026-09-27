import Link from "next/link";
import { FormEvent, useState } from "react";
import { ProductGeneralSection, ProductGeneralData, CategoryBasicInfo } from "./product-general-section";
import { ProductAttributesSection, AttributeDefinition, ProductAttributeValue } from "./product-attributes-section";
import { ProductPhotosSection } from "./product-photos-section";
import { ProductPhotoData } from "./product-photo-card";

interface ProductFormProps {
  initialData?: {
    general?: ProductGeneralData;
    attributes?: ProductAttributeValue[];
    photos?: ProductPhotoData[];
  };
  categories: CategoryBasicInfo[];
  allAttributesDefs: Record<string, AttributeDefinition[]>; // mapping categoryId -> attributes
  onSubmit: (data: FormData) => void;
  onCancelHref: string;
  isSubmitting?: boolean;
}

export function ProductForm({ initialData, categories, allAttributesDefs, onSubmit, onCancelHref, isSubmitting }: ProductFormProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(initialData?.general?.categoryId || "");
  const [categoryChanged, setCategoryChanged] = useState(false);

  const handleCategoryChange = (newCategoryId: string) => {
    setSelectedCategoryId(newCategoryId);
    if (initialData?.general?.categoryId && initialData.general.categoryId !== newCategoryId) {
      setCategoryChanged(true);
    } else {
      setCategoryChanged(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    onSubmit(formData);
  };

  const currentCategoryAttributes = selectedCategoryId ? (allAttributesDefs[selectedCategoryId] || []) : [];

  return (
    <form onSubmit={handleSubmit} className="space-y-10" noValidate>
      
      <ProductGeneralSection 
        initialData={initialData?.general}
        categories={categories}
        onCategoryChange={handleCategoryChange}
      />

      <ProductAttributesSection 
        attributesDef={currentCategoryAttributes}
        initialValues={initialData?.attributes}
        categoryChangedWarning={categoryChanged}
      />

      <ProductPhotosSection 
        initialPhotos={initialData?.photos}
      />

      <div className="flex justify-end gap-3 pt-6 border-t mt-8">
        <Link 
          href={onCancelHref}
          className="px-4 py-2 border rounded hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
        >
          Cancelar
        </Link>
        <button 
          type="submit" 
          disabled={isSubmitting}
          className="px-6 py-2 bg-black text-white rounded font-medium hover:bg-gray-800 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
        >
          {isSubmitting ? "Guardando..." : "Guardar producto"}
        </button>
      </div>

    </form>
  );
}
