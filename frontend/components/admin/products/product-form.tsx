import { FormEvent, useCallback, useRef, useState } from "react";
import { ProductGeneralSection, ProductGeneralData, CategoryBasicInfo } from "./product-general-section";
import { ProductAttributesSection, AttributeDefinition, ProductAttributeValue } from "./product-attributes-section";
import { ProductPhotosSection } from "./product-photos-section";
import { ProductPhotoData } from "./product-photo-card";
import { Modal } from "../../ui/modal";

interface ProductFormProps {
  initialData?: {
    general?: ProductGeneralData;
    attributes?: ProductAttributeValue[];
    photos?: ProductPhotoData[];
  };
  categories: CategoryBasicInfo[];
  allAttributesDefs: Record<string, AttributeDefinition[]>; // mapping categoryId -> attributes
  onSubmit: (data: FormData) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

export function ProductForm({
  initialData,
  categories,
  allAttributesDefs,
  onSubmit,
  onCancel,
  isSubmitting,
}: ProductFormProps) {
  const formRef = useRef<HTMLFormElement>(null);

  // --- Category state ---
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    initialData?.general?.categoryId || ""
  );
  const [attributeValues, setAttributeValues] = useState<Record<string, string>>(() => {
    const vals: Record<string, string> = {};
    initialData?.attributes?.forEach((a) => {
      vals[a.key] = a.value;
    });
    return vals;
  });

  // --- Category change confirmation ---
  const [pendingCategoryId, setPendingCategoryId] = useState<string | null>(null);
  const categorySelectRef = useRef<HTMLSelectElement | null>(null);

  const hasAttributeInput = useCallback(() => {
    return Object.values(attributeValues).some((v) => v !== "" && v !== "false");
  }, [attributeValues]);

  const handleCategoryChangeRequest = useCallback(
    (newCategoryId: string, selectEl: HTMLSelectElement) => {
      categorySelectRef.current = selectEl;
      if (selectedCategoryId && selectedCategoryId !== newCategoryId && hasAttributeInput()) {
        // Block the change, show confirmation dialog
        setPendingCategoryId(newCategoryId);
        // Revert the <select> visually to the current category
        selectEl.value = selectedCategoryId;
      } else {
        setSelectedCategoryId(newCategoryId);
        setAttributeValues({});
        setIsDirty(true);
      }
    },
    [selectedCategoryId, hasAttributeInput]
  );

  const confirmCategoryChange = () => {
    if (pendingCategoryId) {
      setSelectedCategoryId(pendingCategoryId);
      setAttributeValues({});
      if (categorySelectRef.current) {
        categorySelectRef.current.value = pendingCategoryId;
      }
      setPendingCategoryId(null);
      setIsDirty(true);
    }
  };

  const cancelCategoryChange = () => {
    setPendingCategoryId(null);
  };

  const handleAttributeChange = useCallback((key: string, value: string) => {
    setAttributeValues((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  }, []);

  // --- Dirty tracking ---
  const [isDirty, setIsDirty] = useState(false);
  const handleFieldChange = useCallback(() => {
    setIsDirty(true);
  }, []);

  // --- Unsaved changes confirmation ---
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);

  const handleCancelClick = () => {
    if (isDirty) {
      setShowDiscardDialog(true);
    } else {
      onCancel();
    }
  };

  const confirmDiscard = () => {
    setShowDiscardDialog(false);
    onCancel();
  };

  const cancelDiscard = () => {
    setShowDiscardDialog(false);
  };

  // --- Submit ---
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    onSubmit(formData);
  };

  const currentCategoryAttributes = selectedCategoryId
    ? allAttributesDefs[selectedCategoryId] || []
    : [];

  return (
    <>
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        onChange={handleFieldChange}
        className="space-y-10"
        noValidate
      >
        <ProductGeneralSection
          initialData={initialData?.general}
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onCategoryChange={handleCategoryChangeRequest}
        />

        <ProductAttributesSection
          attributesDef={currentCategoryAttributes}
          attributeValues={attributeValues}
          onAttributeChange={handleAttributeChange}
        />

        <ProductPhotosSection initialPhotos={initialData?.photos} />

        <div className="flex justify-end gap-3 pt-6 border-t mt-8">
          <button
            type="button"
            onClick={handleCancelClick}
            className="px-4 py-2 border rounded hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2 bg-black text-white rounded font-medium hover:bg-gray-800 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
          >
            {isSubmitting ? "Guardando..." : "Guardar producto"}
          </button>
        </div>
      </form>

      {/* Dialog: Category change confirmation */}
      <Modal
        isOpen={pendingCategoryId !== null}
        onClose={cancelCategoryChange}
        title="Cambiar categoría"
        description="Al cambiar de categoría, los atributos actuales pueden dejar de ser compatibles. Revisa esta acción antes de continuar."
      >
        <div className="space-y-4 text-sm text-gray-700">
          <p>Los valores de atributos actuales pueden requerir ser reemplazados por los de la nueva categoría.</p>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={cancelCategoryChange}
              className="px-4 py-2 border rounded hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={confirmCategoryChange}
              className="px-4 py-2 bg-black text-white rounded font-medium hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
            >
              Cambiar categoría
            </button>
          </div>
        </div>
      </Modal>

      {/* Dialog: Discard unsaved changes */}
      <Modal
        isOpen={showDiscardDialog}
        onClose={cancelDiscard}
        title="Descartar cambios"
        description="Tienes cambios sin guardar. Si sales ahora, se perderán los cambios realizados en este formulario."
      >
        <div className="space-y-4 text-sm text-gray-700">
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={cancelDiscard}
              className="px-4 py-2 border rounded hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
            >
              Seguir editando
            </button>
            <button
              type="button"
              onClick={confirmDiscard}
              className="px-4 py-2 bg-red-600 text-white rounded font-medium hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2"
            >
              Descartar cambios
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
