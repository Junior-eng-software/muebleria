import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  deleteProductPhoto,
  getUploadSignature,
  registerProductPhoto,
} from "../../../lib/admin/products";
import { productRequestMessage } from "../../../lib/admin/product-errors";
import { uploadToCloudinary } from "../../../lib/admin/upload-product-photo";
import { ProductPhotoData, ProductPhotoCard } from "./product-photo-card";
import { Modal } from "../../ui/modal";
import { useToast } from "../../ui/toast";

export interface ProductPhotosSectionProps {
  initialPhotos?: ProductPhotoData[];
  productId?: string;
  onLocalChange?: () => void;
}

export interface ProductPhotosHandle {
  hasPending: () => boolean;
  uploadPending: (
    productId: string,
  ) => Promise<{ total: number; failed: number }>;
}

export type ValidationResult =
  { valid: true } | { valid: false; reason: "unsupported-type" | "too-large" };

export function validateProductPhotoFile(file: File): ValidationResult {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return { valid: false, reason: "unsupported-type" };
  }
  if (file.size > 10 * 1024 * 1024)
    return { valid: false, reason: "too-large" };
  return { valid: true };
}

let nextLocalPhotoId = 0;

export const ProductPhotosSection = forwardRef<
  ProductPhotosHandle,
  ProductPhotosSectionProps
>(function ProductPhotosSection(
  { initialPhotos = [], productId, onLocalChange },
  ref,
) {
  const [photos, setPhotos] = useState<ProductPhotoData[]>(initialPhotos);
  const photosRef = useRef(photos);
  const objectUrls = useRef(new Set<string>());
  const activeIds = useRef(new Set<string>());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();
  const { show } = useToast();

  const changePhotos = useCallback(
    (change: (current: ProductPhotoData[]) => ProductPhotoData[]) => {
      const next = change(photosRef.current);
      photosRef.current = next;
      setPhotos(next);
    },
    [],
  );
  const patchPhoto = useCallback(
    (id: string, patch: Partial<ProductPhotoData>) => {
      changePhotos((current) =>
        current.map((photo) =>
          photo.id === id ? { ...photo, ...patch } : photo,
        ),
      );
    },
    [changePhotos],
  );

  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const uploadOne = useCallback(
    async (id: string, targetProductId: string): Promise<boolean> => {
      if (activeIds.current.has(id)) return false;
      const current = photosRef.current.find((photo) => photo.id === id);
      if (!current || current.persisted || !current.file) return false;
      activeIds.current.add(id);
      try {
        let registration = current.registration;
        if (!registration) {
          patchPhoto(id, { state: "uploading", errorMessage: undefined });
          const authorization = await getUploadSignature(targetProductId, {
            contentType: current.file.type,
            sizeBytes: current.file.size,
            fileName: current.file.name,
          });
          registration = await uploadToCloudinary(
            current.file,
            authorization,
            current.partLabel?.trim() || null,
            current.sortOrder,
          );
          // Retain metadata before registration so a retry never blindly uploads again.
          patchPhoto(id, { registration, state: "registering" });
        } else {
          patchPhoto(id, { state: "registering", errorMessage: undefined });
        }
        const saved = await registerProductPhoto(targetProductId, registration);
        if (objectUrls.current.delete(current.secureUrl))
          URL.revokeObjectURL(current.secureUrl);
        changePhotos((items) =>
          items.map((photo) =>
            photo.id === id
              ? {
                  id: saved.id,
                  secureUrl: saved.secureUrl,
                  partLabel: saved.partLabel,
                  sortOrder: saved.sortOrder,
                  state: "success" as const,
                  persisted: true,
                }
              : photo,
          ),
        );
        onLocalChange?.();
        show("success", "Fotografía registrada correctamente.");
        return true;
      } catch (error) {
        const message =
          error instanceof Error && !("status" in error)
            ? error.message
            : productRequestMessage(error);
        patchPhoto(id, { state: "error", errorMessage: message });
        show("error", message);
        return false;
      } finally {
        activeIds.current.delete(id);
      }
    },
    [changePhotos, onLocalChange, patchPhoto, show],
  );

  useImperativeHandle(
    ref,
    () => ({
      hasPending: () =>
        photosRef.current.some(
          (photo) => !photo.persisted && Boolean(photo.file),
        ),
      uploadPending: async (targetProductId) => {
        const pending = photosRef.current.filter(
          (photo) => !photo.persisted && Boolean(photo.file),
        );
        let failed = 0;
        for (const photo of pending) {
          if (!(await uploadOne(photo.id, targetProductId))) failed++;
        }
        return { total: pending.length, failed };
      },
    }),
    [uploadOne],
  );

  const handleFileSelect = useCallback(
    (files: FileList) => {
      if (files.length === 0) return;
      const accepted: ProductPhotoData[] = [];
      let count = photosRef.current.length;
      let limitShown = false;
      for (const file of Array.from(files)) {
        if (count >= 8) {
          if (!limitShown)
            show(
              "info",
              "Has alcanzado el máximo de 8 fotografías. Elimina una para poder agregar otra.",
            );
          limitShown = true;
          break;
        }
        const validation = validateProductPhotoFile(file);
        if (!validation.valid) {
          show(
            "error",
            validation.reason === "unsupported-type"
              ? "Formato no permitido. Usa imágenes JPG, PNG o WebP."
              : "La imagen supera el máximo de 10 MiB.",
          );
          continue;
        }
        const url = URL.createObjectURL(file);
        objectUrls.current.add(url);
        accepted.push({
          id: `local-${++nextLocalPhotoId}`,
          secureUrl: url,
          partLabel: "",
          sortOrder: count++,
          state: "pending",
          file,
        });
      }
      if (accepted.length) {
        changePhotos((current) => [...current, ...accepted]);
        onLocalChange?.();
      }
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    [changePhotos, onLocalChange, show],
  );

  const removePhoto = async () => {
    if (!deleteTarget || isDeleting) return;
    const target = photosRef.current.find((photo) => photo.id === deleteTarget);
    if (!target || activeIds.current.has(target.id)) return;
    setIsDeleting(true);
    setDeleteError(undefined);
    try {
      if (target.persisted) {
        if (!productId)
          throw new Error("Guarda el producto antes de retirar la fotografía.");
        await deleteProductPhoto(productId, target.id);
      } else {
        if (objectUrls.current.delete(target.secureUrl))
          URL.revokeObjectURL(target.secureUrl);
        onLocalChange?.();
      }
      changePhotos((current) =>
        current
          .filter((photo) => photo.id !== target.id)
          .map((photo, index) =>
            photo.persisted ? photo : { ...photo, sortOrder: index },
          ),
      );
      setDeleteTarget(null);
      if (target.persisted)
        show("success", "Fotografía retirada del producto.");
    } catch (error) {
      setDeleteError(
        error instanceof Error && !("status" in error)
          ? error.message
          : productRequestMessage(error),
      );
    } finally {
      setIsDeleting(false);
    }
  };

    const movePhoto = (id: string, direction: -1 | 1) => {
      const current = photosRef.current;
      const position = current.findIndex((photo) => photo.id === id);
      const adjacent = position + direction;
      if (
        position < 0 || adjacent < 0 || adjacent >= current.length ||
        current[position].persisted || current[adjacent].persisted
      ) return;
      changePhotos((current) => {
      const index = current.findIndex((photo) => photo.id === id);
      const other = index + direction;
      if (
        index < 0 ||
        other < 0 ||
        other >= current.length ||
        current[index].persisted ||
        current[other].persisted
      )
        return current;
      const next = [...current];
      [next[index], next[other]] = [next[other], next[index]];
      return next.map((photo, position) =>
        photo.persisted
          ? photo
          : {
              ...photo,
              sortOrder: position,
              registration: photo.registration
                ? { ...photo.registration, sortOrder: position }
                : undefined,
            },
      );
    });
    onLocalChange?.();
  };

  const isAtCapacity = photos.length >= 8;
  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 border-b pb-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-medium text-gray-900">
            Fotografías del producto
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Formatos permitidos: JPG, PNG y WebP. Máximo 10 MiB por imagen.
            Hasta 8 fotografías.
          </p>
        </div>
        <div className="self-start rounded bg-gray-100 px-2 py-1 text-sm font-medium text-gray-600 sm:self-auto">
          {photos.length} / 8
        </div>
      </div>
      <div
        className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${isAtCapacity ? "border-gray-200 bg-gray-50 opacity-60" : "cursor-pointer hover:border-black hover:bg-gray-50"}`}
        onDragOver={
          isAtCapacity
            ? undefined
            : (event) => {
                event.preventDefault();
                event.stopPropagation();
              }
        }
        onDrop={
          isAtCapacity
            ? undefined
            : (event) => {
                event.preventDefault();
                event.stopPropagation();
                handleFileSelect(event.dataTransfer.files);
              }
        }
        onClick={() => !isAtCapacity && fileInputRef.current?.click()}
      >
        <div className="mx-auto mb-3 h-12 w-12 text-gray-400">
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        </div>
        <p className="font-medium text-gray-900">
          Arrastra imágenes aquí o haz clic para seleccionar
        </p>
        <p className="mt-1 text-sm text-gray-500">Solo JPG, PNG o WebP</p>
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={isAtCapacity}
          onChange={(event) => {
            if (event.target.files) handleFileSelect(event.target.files);
          }}
        />
      </div>
      {photos.length ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {photos.map((photo, index) => (
              <ProductPhotoCard
                key={photo.id}
                photo={photo}
                isFirst={index === 0 || Boolean(photos[index - 1]?.persisted)}
                isLast={index === photos.length - 1 || Boolean(photos[index + 1]?.persisted)}
              onRemove={setDeleteTarget}
              onMoveDown={(id) => movePhoto(id, -1)}
              onMoveUp={(id) => movePhoto(id, 1)}
              onRetry={
                photo.state === "error" && productId
                  ? (id) => {
                      void uploadOne(id, productId);
                    }
                  : undefined
              }
              onPartLabelChange={(id, value) => {
                patchPhoto(id, {
                  partLabel: value,
                  registration: photo.registration
                    ? { ...photo.registration, partLabel: value.trim() || null }
                    : undefined,
                });
                onLocalChange?.();
              }}
            />
          ))}
        </div>
      ) : (
        <div className="py-8 text-center text-sm text-gray-500">
          Aún no se han añadido fotografías.
        </div>
      )}
      <Modal
        isOpen={deleteTarget !== null}
        onClose={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
        title="Eliminar fotografía"
        description="¿Estás seguro de que deseas eliminar esta fotografía del producto?"
      >
        <div className="space-y-4 text-sm text-gray-700">
          <p>
            La fotografía será retirada de la vista. Esta acción no se puede
            deshacer.
          </p>
          {deleteError && (
            <p role="alert" className="text-red-600">
              {deleteError}
            </p>
          )}
          <div className="flex justify-end gap-3 border-t pt-4">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              disabled={isDeleting}
              className="rounded border px-4 py-2 hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                void removePhoto();
              }}
              disabled={isDeleting}
              className="rounded bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {isDeleting ? "Eliminando..." : "Eliminar fotografía"}
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
});
