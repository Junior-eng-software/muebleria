import { useState, useRef, useEffect, useCallback } from "react";
import { ProductPhotoData, ProductPhotoCard } from "./product-photo-card";
import { Modal } from "../../ui/modal";
import { useToast } from "../../ui/toast";

export interface ProductPhotosSectionProps {
  initialPhotos?: ProductPhotoData[];
}

export type ValidationResult =
  { valid: true } | { valid: false; reason: "unsupported-type" | "too-large" };

export function validateProductPhotoFile(file: File): ValidationResult {
  const allowedMimes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedMimes.includes(file.type)) {
    return { valid: false, reason: "unsupported-type" };
  }

  const maxSize = 10 * 1024 * 1024; // 10 MiB
  if (file.size > maxSize) {
    return { valid: false, reason: "too-large" };
  }

  return { valid: true };
}

/** Track which IDs were created by createObjectURL so we only revoke those */
function isLocalObjectUrl(url: string): boolean {
  return url.startsWith("blob:");
}

export function ProductPhotosSection({
  initialPhotos = [],
}: ProductPhotosSectionProps) {
  const [photos, setPhotos] = useState<ProductPhotoData[]>(initialPhotos);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const { show } = useToast();
  const MAX_PHOTOS = 8;

  // --- ObjectURL cleanup on unmount ---
  useEffect(() => {
    return () => {
      // On unmount, revoke any remaining local ObjectURLs
      photos.forEach((p) => {
        if (isLocalObjectUrl(p.secureUrl)) {
          URL.revokeObjectURL(p.secureUrl);
        }
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cleanup only on unmount
  }, []);

  const handleFileSelect = useCallback(
    (files: FileList) => {
      if (files.length === 0) return;

      const newPhotos: ProductPhotoData[] = [];
      let currentCount = photos.length;
      let limitReachedShown = false;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        if (currentCount >= MAX_PHOTOS) {
          if (!limitReachedShown) {
            show(
              "info",
              "Has alcanzado el máximo de 8 fotografías. Elimina una para poder agregar otra.",
            );
            limitReachedShown = true;
          }
          break; // Stop processing further files, do NOT create ObjectURLs
        }

        const validation = validateProductPhotoFile(file);
        if (!validation.valid) {
          if (validation.reason === "unsupported-type") {
            show(
              "error",
              "Formato no permitido. Usa imágenes JPG, PNG o WebP.",
            );
          } else if (validation.reason === "too-large") {
            show("error", `La imagen supera el máximo de 10 MiB.`);
          }
          continue; // Skip invalid file
        }

        // Valid file: create ObjectURL and add
        newPhotos.push({
          id: `mock-id-${Date.now()}-${i}`,
          secureUrl: URL.createObjectURL(file),
          sortOrder: currentCount,
          state: "uploading" as const,
        });
        currentCount++;
      }

      if (newPhotos.length > 0) {
        setPhotos((prev) => [...prev, ...newPhotos]);

        // Simulate finish upload after 1.5s
        newPhotos.forEach((photo) => {
          setTimeout(() => {
            setPhotos((current) =>
              current.map((p) =>
                p.id === photo.id ? { ...p, state: "success" as const } : p,
              ),
            );
          }, 1500);
        });
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [photos.length, show],
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) handleFileSelect(e.target.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files);
    }
  };

  const confirmRemovePhoto = () => {
    if (!deleteTarget) return;
    setPhotos((prev) => {
      const removed = prev.find((p) => p.id === deleteTarget);
      if (removed && isLocalObjectUrl(removed.secureUrl)) {
        URL.revokeObjectURL(removed.secureUrl);
      }
      const filtered = prev.filter((p) => p.id !== deleteTarget);
      return filtered.map((p, index) => ({ ...p, sortOrder: index }));
    });
    setDeleteTarget(null);
  };

  const movePhotoDown = (id: string) => {
    setPhotos((prev) => {
      const index = prev.findIndex((p) => p.id === id);
      if (index <= 0) return prev;
      const updated = [...prev];
      [updated[index - 1], updated[index]] = [
        updated[index],
        updated[index - 1],
      ];
      return updated.map((p, i) => ({ ...p, sortOrder: i }));
    });
  };

  const movePhotoUp = (id: string) => {
    setPhotos((prev) => {
      const index = prev.findIndex((p) => p.id === id);
      if (index < 0 || index >= prev.length - 1) return prev;
      const updated = [...prev];
      [updated[index], updated[index + 1]] = [
        updated[index + 1],
        updated[index],
      ];
      return updated.map((p, i) => ({ ...p, sortOrder: i }));
    });
  };

  const isAtCapacity = photos.length >= MAX_PHOTOS;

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
          {photos.length} / {MAX_PHOTOS}
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div
        className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
          isAtCapacity
            ? "border-gray-200 bg-gray-50 opacity-60"
            : "cursor-pointer hover:border-black hover:bg-gray-50"
        }`}
        onDragOver={isAtCapacity ? undefined : handleDragOver}
        onDrop={isAtCapacity ? undefined : handleDrop}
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
          onChange={handleInputChange}
        />
      </div>

      {/* Grid of photos */}
      {photos.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {photos.map((photo, index) => (
            <ProductPhotoCard
              key={photo.id}
              photo={photo}
              isFirst={index === 0}
              isLast={index === photos.length - 1}
              onRemove={(id) => setDeleteTarget(id)}
              onMoveDown={movePhotoDown}
              onMoveUp={movePhotoUp}
            />
          ))}
        </div>
      ) : (
        <div className="py-8 text-center text-sm text-gray-500">
          Aún no se han añadido fotografías.
        </div>
      )}

      {/* Dialog: Confirm photo delete */}
      <Modal
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Eliminar fotografía"
        description="¿Estás seguro de que deseas eliminar esta fotografía del producto?"
      >
        <div className="space-y-4 text-sm text-gray-700">
          <p>
            La fotografía será retirada de la vista. Esta acción no se puede
            deshacer.
          </p>
          <div className="flex justify-end gap-3 border-t pt-4">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="rounded border px-4 py-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={confirmRemovePhoto}
              className="rounded bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2"
            >
              Eliminar fotografía
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
