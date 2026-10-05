import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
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
import { ProductFormStepper } from "./product-form-stepper";
import { Modal } from "../../ui/modal";
import { useToast } from "../../ui/toast";
import {
  useAdminNavigationGuard,
  useRegisterAdminLeaveGuard,
} from "../shell/admin-navigation-guard";

const productSteps = [
  { id: "product-general", label: "Información general" },
  { id: "product-attributes", label: "Atributos" },
  { id: "product-photos", label: "Fotografías" },
];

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
  const { canNavigate } = useAdminNavigationGuard();
  const photoRef = useRef<ProductPhotosHandle>(null);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const saveInFlight = useRef(false);
  const productIdRef = useRef(initialProduct?.id);
  const [productId, setProductId] = useState(initialProduct?.id);
  const [, refreshPendingPhotos] = useReducer(
    (revision: number) => revision + 1,
    0,
  );
  const [pendingCategoryId, setPendingCategoryId] = useState<string | null>(
    null,
  );
  const [requestError, setRequestError] = useState<string>();
  const [attributeError, setAttributeError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const sections = productSteps.map((step) => sectionRefs.current[step.id]);
    if (sections.some((section) => !section)) return;

    const visible = new Set<string>();
    // A 15%-50% viewport band favors the later section while two overlap.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        for (let index = productSteps.length - 1; index >= 0; index--) {
          if (visible.has(productSteps[index].id)) {
            setActiveStep(index);
            break;
          }
        }
      },
      { rootMargin: "-15% 0px -50% 0px", threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section!));
    return () => observer.disconnect();
  }, []);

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

  const hasPendingPhotos = Boolean(photoRef.current?.hasPending());
  const hasUnsavedChanges = isDirty || hasPendingPhotos;
  useRegisterAdminLeaveGuard(
    hasUnsavedChanges,
    productId && !initialProduct
      ? "El producto ya está guardado. Si sales ahora, solo perderás cambios locales y fotografías pendientes."
      : undefined,
  );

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
    if (productIdRef.current && !isDirty && !photoRef.current?.hasPending())
      return;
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
      refreshPendingPhotos();
      if (uploadResult?.failed) {
        setRequestError(
          `Producto guardado. ${uploadResult.failed} fotografía(s) no se completaron. Reintenta solo esas fotografías; el producto no se creará de nuevo.`,
        );
      } else {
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
    if (canNavigate(onCancel, cancelButtonRef.current)) onCancel();
  };

  const navigateToStep = (index: number) => {
    const step = productSteps[index];
    if (!step) return;
    const target = sectionRefs.current[step.id];
    if (!target) return;
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setActiveStep(index);
    target.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <>
      <ProductFormStepper
        steps={productSteps}
        activeStep={activeStep}
        onStepClick={navigateToStep}
      />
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
        <div
          id="product-general"
          ref={(node) => {
            sectionRefs.current["product-general"] = node;
          }}
          className="scroll-mt-20"
        >
          <ProductGeneralSection
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            register={register}
            errors={errors}
            onCategoryChange={requestCategoryChange}
          />
        </div>
        <div
          id="product-attributes"
          ref={(node) => {
            sectionRefs.current["product-attributes"] = node;
          }}
          className="scroll-mt-20"
        >
          <ProductAttributesSection
            attributesDef={definitions}
            attributeValues={attributeValues}
            onAttributeChange={onAttributeChange}
            error={attributeError}
          />
        </div>
        <div
          id="product-photos"
          ref={(node) => {
            sectionRefs.current["product-photos"] = node;
          }}
          className="scroll-mt-20"
        >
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
            onLocalChange={refreshPendingPhotos}
          />
        </div>
        {requestError && (
          <p role="alert" className="text-sm text-red-600">
            {requestError}
          </p>
        )}
        <div className="mt-8 flex justify-end gap-3 border-t pt-6">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={cancel}
            className="rounded border px-4 py-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving || (Boolean(productId) && !hasUnsavedChanges)}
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
    </>
  );
}
