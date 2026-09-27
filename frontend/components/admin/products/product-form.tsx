import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import type {
  Category,
  AttributeDefinition,
} from "../../../lib/admin/categories";
import {
  productRequestMessage,
  validationFieldErrors,
} from "../../../lib/admin/product-errors";
import {
  productSchema,
  validateProductAttributes,
  type ProductFormValues,
} from "../../../lib/admin/product-schema";
import {
  createProduct,
  updateProduct,
  type Product,
  type ProductPhoto,
} from "../../../lib/admin/products";
import { ApiError } from "../../../lib/api";
import { ProductGeneralSection } from "./product-general-section";
import { ProductAttributesSection } from "./product-attributes-section";
import {
  ProductPhotosSection,
  type ProductPhotosHandle,
} from "./product-photos-section";
import { Modal } from "../../ui/modal";
import { useToast } from "../../ui/toast";

export function reconcileAttributes(
  oldDefs: AttributeDefinition[],
  newDefs: AttributeDefinition[],
  currentValues: Record<string, string | number | boolean>,
): Record<string, string | number | boolean> {
  const next = new Map(
    newDefs.map((definition) => [definition.key, definition]),
  );
  return Object.fromEntries(
    Object.entries(currentValues).filter(([key]) => {
      const oldType = oldDefs.find(
        (definition) => definition.key === key,
      )?.dataType;
      return oldType !== undefined && next.get(key)?.dataType === oldType;
    }),
  );
}

interface ProductFormProps {
  categories: Category[];
  initialProduct?: Product;
  initialPhotos?: ProductPhoto[];
  onCancel: () => void;
  onSaved?: (product: Product) => void;
  onPersisted?: (productId: string) => void;
}

export function ProductForm({
  categories,
  initialProduct,
  initialPhotos = [],
  onCancel,
  onSaved,
  onPersisted,
}: ProductFormProps) {
  const { show } = useToast();
  const photoRef = useRef<ProductPhotosHandle>(null);
  const saveInFlight = useRef(false);
  const productIdRef = useRef(initialProduct?.id);
  const [productId, setProductId] = useState(initialProduct?.id);
  const [localDirty, setLocalDirty] = useState(false);
  const [pendingCategoryId, setPendingCategoryId] = useState<string | null>(
    null,
  );
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const [requestError, setRequestError] = useState<string>();
  const [attributeError, setAttributeError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    reset,
    setError,
    watch,
    formState: { errors, isDirty },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: initialProduct
      ? {
          categoryId: initialProduct.categoryId,
          name: initialProduct.name,
          slug: initialProduct.slug,
          description: initialProduct.description,
          attributes: initialProduct.attributes,
        }
      : { categoryId: "", name: "", slug: "", description: "", attributes: {} },
  });

  const selectedCategoryId = watch("categoryId");
  const attributeValues = watch("attributes") ?? {};
  const definitions =
    categories.find((category) => category.id === selectedCategoryId)
      ?.attributes ?? [];

  const applyCategory = useCallback(
    (newId: string, preserve: boolean) => {
      const oldId = getValues("categoryId");
      const oldDefs =
        categories.find((category) => category.id === oldId)?.attributes ?? [];
      const newDefs =
        categories.find((category) => category.id === newId)?.attributes ?? [];
      const values = preserve
        ? reconcileAttributes(oldDefs, newDefs, getValues("attributes"))
        : {};
      setValue("categoryId", newId, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setValue("attributes", values, { shouldDirty: true });
      setAttributeError(undefined);
    },
    [categories, getValues, setValue],
  );

  const requestCategoryChange = (newId: string) => {
    const currentId = getValues("categoryId");
    if (
      currentId &&
      currentId !== newId &&
      Object.keys(getValues("attributes")).length > 0
    ) {
      setPendingCategoryId(newId);
    } else {
      applyCategory(newId, false);
    }
  };

  const onAttributeChange = (
    key: string,
    value: string | number | boolean | undefined,
  ) => {
    const values = { ...getValues("attributes") };
    if (value === undefined || value === "") delete values[key];
    else values[key] = value;
    setValue("attributes", values, { shouldDirty: true, shouldValidate: true });
    setAttributeError(undefined);
  };

  const submit = async (values: ProductFormValues) => {
    if (saveInFlight.current) return;
    let attributes: ProductFormValues["attributes"];
    try {
      attributes = validateProductAttributes(values.attributes, definitions);
      setAttributeError(undefined);
    } catch (error) {
      setAttributeError(
        error instanceof Error ? error.message : "Revisa los atributos.",
      );
      return;
    }

    saveInFlight.current = true;
    setIsSaving(true);
    setRequestError(undefined);
    try {
      const input = { ...values, attributes };
      const existingId = productIdRef.current;
      const saved = existingId
        ? isDirty
          ? await updateProduct(existingId, input)
          : {
              id: existingId,
              ...input,
            }
        : await createProduct(input);
      if (!existingId) {
        productIdRef.current = saved.id;
        setProductId(saved.id);
        onPersisted?.(saved.id);
      }
      reset({
        categoryId: saved.categoryId,
        name: saved.name,
        slug: saved.slug,
        description: saved.description,
        attributes: saved.attributes,
      });
      const uploadResult = await photoRef.current?.uploadPending(saved.id);
      if (uploadResult?.failed) {
        setLocalDirty(true);
        setRequestError(
          `Producto guardado. ${uploadResult.failed} fotografía(s) no se completaron. Reintenta solo esas fotografías; el producto no se creará de nuevo.`,
        );
      } else {
        setLocalDirty(false);
        show(
          "success",
          existingId
            ? "Producto guardado correctamente."
            : "Producto creado correctamente.",
        );
        onSaved?.(saved);
      }
    } catch (error) {
      setRequestError(productRequestMessage(error));
      if (error instanceof ApiError && error.status === 409) {
        setError("slug", { message: productRequestMessage(error) });
      }
      for (const [field, message] of Object.entries(
        validationFieldErrors(error),
      )) {
        if (
          field === "name" ||
          field === "slug" ||
          field === "description" ||
          field === "categoryId"
        ) {
          setError(field, { message });
        } else if (field.startsWith("attributes")) {
          setAttributeError(message);
        }
      }
    } finally {
      saveInFlight.current = false;
      setIsSaving(false);
    }
  };

  const cancel = () => {
    if (isDirty || localDirty || photoRef.current?.hasPending())
      setShowDiscardDialog(true);
    else onCancel();
  };

  return (
    <>
      <form onSubmit={handleSubmit(submit)} className="space-y-10" noValidate>
        {productId && !initialProduct && (
          <p
            role="status"
            className="rounded border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"
          >
            El producto ya está guardado. Las fotografías pendientes pueden
            reintentarse sin volver a crearlo.
          </p>
        )}
        <ProductGeneralSection
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          register={register}
          errors={errors}
          onCategoryChange={requestCategoryChange}
        />
        <ProductAttributesSection
          attributesDef={definitions}
          attributeValues={attributeValues}
          onAttributeChange={onAttributeChange}
          error={attributeError}
        />
        <ProductPhotosSection
          ref={photoRef}
          initialPhotos={initialPhotos.map((photo) => ({
            id: photo.id,
            secureUrl: photo.secureUrl,
            partLabel: photo.partLabel,
            sortOrder: photo.sortOrder,
            state: "ready",
            persisted: true,
          }))}
          productId={productId}
          onLocalChange={() => setLocalDirty(true)}
        />
        {requestError && (
          <p role="alert" className="text-sm text-red-600">
            {requestError}
          </p>
        )}
        <div className="mt-8 flex justify-end gap-3 border-t pt-6">
          <button
            type="button"
            onClick={cancel}
            className="rounded border px-4 py-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded bg-black px-6 py-2 font-medium text-white hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 disabled:opacity-50"
          >
            {isSaving
              ? "Guardando..."
              : productId
                ? "Guardar cambios"
                : "Crear producto"}
          </button>
        </div>
      </form>
      <Modal
        isOpen={pendingCategoryId !== null}
        onClose={() => setPendingCategoryId(null)}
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
              onClick={() => setPendingCategoryId(null)}
              className="rounded border px-4 py-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                if (pendingCategoryId) applyCategory(pendingCategoryId, true);
                setPendingCategoryId(null);
                show(
                  "info",
                  "Categoría actualizada. Revisa los atributos del producto.",
                );
              }}
              className="rounded bg-black px-4 py-2 font-medium text-white hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
            >
              Cambiar categoría
            </button>
          </div>
        </div>
      </Modal>
      <Modal
        isOpen={showDiscardDialog}
        onClose={() => setShowDiscardDialog(false)}
        title="Descartar cambios"
        description={
          productId && !initialProduct
            ? "El producto ya está guardado. Si sales ahora, solo perderás cambios locales y fotografías pendientes."
            : "Tienes cambios sin guardar. Si sales ahora, se perderán los cambios realizados en este formulario."
        }
      >
        <div className="space-y-4 text-sm text-gray-700">
          <div className="flex justify-end gap-3 border-t pt-4">
            <button
              type="button"
              onClick={() => setShowDiscardDialog(false)}
              className="rounded border px-4 py-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
            >
              Seguir editando
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2"
            >
              Descartar cambios
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
