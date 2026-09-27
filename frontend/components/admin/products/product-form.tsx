import { FormEvent, useCallback, useRef, useState } from "react";
import {
  ProductGeneralSection,
  ProductGeneralData,
  CategoryBasicInfo,
} from "./product-general-section";
import {
  ProductAttributesSection,
  AttributeDefinition,
  ProductAttributeValue,
} from "./product-attributes-section";
import { ProductPhotosSection } from "./product-photos-section";
import { ProductPhotoData } from "./product-photo-card";
import { Modal } from "../../ui/modal";
import { useToast, ToastContainer } from "../../ui/toast";

export function reconcileAttributes(
  oldDefs: AttributeDefinition[],
  newDefs: AttributeDefinition[],
  currentValues: Record<string, string>,
): Record<string, string> {
  const reconciled: Record<string, string> = {};

  const newDefsMap = new Map(newDefs.map((d) => [d.key, d]));

  for (const oldDef of oldDefs) {
    const val = currentValues[oldDef.key];
    if (val !== undefined && val !== "") {
      const newDef = newDefsMap.get(oldDef.key);
      if (newDef && newDef.dataType === oldDef.dataType) {
        reconciled[oldDef.key] = val;
      }
    }
  }

  return reconciled;
}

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
  const { toasts, show, dismiss } = useToast();

  // --- Category state ---
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    initialData?.general?.categoryId || "",
  );
  const [attributeValues, setAttributeValues] = useState<
    Record<string, string>
  >(() => {
    const vals: Record<string, string> = {};
    initialData?.attributes?.forEach((a) => {
      vals[a.key] = a.value;
    });
    return vals;
  });

  // --- Category change confirmation ---
  const [pendingCategoryId, setPendingCategoryId] = useState<string | null>(
    null,
  );
  const categorySelectRef = useRef<HTMLSelectElement | null>(null);

  const hasAttributeInput = useCallback(() => {
    return Object.values(attributeValues).some(
      (v) => v !== "" && v !== "false",
    );
  }, [attributeValues]);

  const handleCategoryChangeRequest = useCallback(
    (newCategoryId: string, selectEl: HTMLSelectElement) => {
      categorySelectRef.current = selectEl;
      if (
        selectedCategoryId &&
        selectedCategoryId !== newCategoryId &&
        hasAttributeInput()
      ) {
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
    [selectedCategoryId, hasAttributeInput],
  );

  const confirmCategoryChange = () => {
    if (pendingCategoryId) {
      const oldDefs = allAttributesDefs[selectedCategoryId] || [];
      const newDefs = allAttributesDefs[pendingCategoryId] || [];
      const newValues = reconcileAttributes(oldDefs, newDefs, attributeValues);

      setSelectedCategoryId(pendingCategoryId);
      setAttributeValues(newValues);

      if (categorySelectRef.current) {
        categorySelectRef.current.value = pendingCategoryId;
      }
      setPendingCategoryId(null);
      setIsDirty(true);

      show("info", "Categoría actualizada. Revisa los atributos del producto.");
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

        <div className="mt-8 flex justify-end gap-3 border-t pt-6">
          <button
            type="button"
            onClick={handleCancelClick}
            className="rounded border px-4 py-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded bg-black px-6 py-2 font-medium text-white hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 disabled:opacity-50"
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
          <p>
            Los valores de atributos actuales pueden requerir ser reemplazados
            por los de la nueva categoría.
          </p>
          <div className="flex justify-end gap-3 border-t pt-4">
            <button
              type="button"
              onClick={cancelCategoryChange}
              className="rounded border px-4 py-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={confirmCategoryChange}
              className="rounded bg-black px-4 py-2 font-medium text-white hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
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
          <div className="flex justify-end gap-3 border-t pt-4">
            <button
              type="button"
              onClick={cancelDiscard}
              className="rounded border px-4 py-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
            >
              Seguir editando
            </button>
            <button
              type="button"
              onClick={confirmDiscard}
              className="rounded bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2"
            >
              Descartar cambios
            </button>
          </div>
        </div>
      </Modal>

      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </>
  );
}
