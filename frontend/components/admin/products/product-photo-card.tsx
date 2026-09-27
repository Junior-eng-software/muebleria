import type { RegisterProductPhotoRequest } from "../../../lib/admin/products";

export type PhotoState =
  "pending" | "ready" | "uploading" | "registering" | "success" | "error";

export interface ProductPhotoData {
  id: string; // temp id for new uploads or real id
  secureUrl: string; // or local object URL for preview
  partLabel?: string | null;
  sortOrder: number;
  state: PhotoState;
  errorMessage?: string;
  file?: File;
  registration?: RegisterProductPhotoRequest;
  persisted?: boolean;
}

interface ProductPhotoCardProps {
  photo: ProductPhotoData;
  onRemove: (id: string) => void;
  onMoveUp?: (id: string) => void;
  onMoveDown?: (id: string) => void;
  onRetry?: (id: string) => void;
  onPartLabelChange?: (id: string, value: string) => void;
  isFirst: boolean;
  isLast: boolean;
}

export function ProductPhotoCard({
  photo,
  onRemove,
  onMoveUp,
  onMoveDown,
  onRetry,
  onPartLabelChange,
  isFirst,
  isLast,
}: ProductPhotoCardProps) {
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-lg border bg-white">
      {/* Aspect ratio square for the image area */}
      <div className="relative w-full bg-gray-100 pb-[100%]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.secureUrl}
          alt={photo.partLabel || "Fotografía del producto"}
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Overlays for different states */}
        {(photo.state === "uploading" || photo.state === "registering") && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/70 p-4 text-center">
            <div className="mb-2 h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-black"></div>
            <span className="text-sm font-medium">
              {photo.state === "registering" ? "Registrando..." : "Subiendo..."}
            </span>
          </div>
        )}

        {photo.state === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center border-2 border-red-500 bg-white/90 p-4 text-center">
            <span className="mb-2 text-red-600">
              <svg
                className="mx-auto h-8 w-8"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </span>
            <span className="mb-2 text-sm font-medium text-red-600">
              {photo.errorMessage || "Error al subir"}
            </span>
            {onRetry && (
              <button
                type="button"
                onClick={() => onRetry(photo.id)}
                className="rounded border bg-white px-3 py-1 text-xs text-black shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
              >
                Reintentar
              </button>
            )}
          </div>
        )}

        {(photo.state === "success" || photo.state === "ready") && (
          <div
            className="absolute left-2 top-2 rounded-full bg-green-500 p-1 text-white shadow-sm"
            role="status"
            aria-label="Imagen lista"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
        )}

        {/* Action buttons (always visible on mobile, hover/focus on desktop) */}
        {photo.state !== "uploading" && photo.state !== "registering" && (
          <button
            type="button"
            onClick={() => onRemove(photo.id)}
            className="absolute right-2 top-2 rounded-md bg-white/90 p-1.5 text-red-600 shadow-sm transition-opacity hover:bg-white focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-red-600 md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
            aria-label="Eliminar fotografía"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Footer info: Order and PartLabel */}
      <div className="flex flex-col gap-2 border-t bg-white p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-gray-500">
            Orden: {photo.sortOrder}
          </span>
          {!photo.persisted && (
            <div className="flex gap-1">
            <button
              type="button"
              onClick={() => onMoveDown?.(photo.id)}
              disabled={
                isFirst ||
                photo.state === "uploading" ||
                photo.state === "registering"
              }
              className="rounded bg-gray-100 p-1 text-gray-600 hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Mover a la izquierda / menor orden"
            >
              <svg
                className="h-3 w-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => onMoveUp?.(photo.id)}
              disabled={
                isLast ||
                photo.state === "uploading" ||
                photo.state === "registering"
              }
              className="rounded bg-gray-100 p-1 text-gray-600 hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Mover a la derecha / mayor orden"
            >
              <svg
                className="h-3 w-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
            </div>
          )}
        </div>

        {photo.persisted ? (
          <div className="flex flex-col">
            <span className="mb-1 text-xs text-gray-500">Parte</span>
            <span className="text-sm text-gray-900">
              {photo.partLabel?.trim() || "Sin especificar"}
            </span>
          </div>
        ) : (
          <div className="flex flex-col">
            <label
              className="mb-1 text-xs text-gray-500"
              htmlFor={`partLabel-${photo.id}`}
            >
              Parte (opcional)
            </label>
            <input
              id={`partLabel-${photo.id}`}
              type="text"
              placeholder="Ej. Frontal"
              value={photo.partLabel ?? ""}
              onChange={(event) =>
                onPartLabelChange?.(photo.id, event.target.value)
              }
              disabled={
                photo.state === "uploading" || photo.state === "registering"
              }
              className="w-full border-b border-gray-200 bg-transparent p-1 text-sm outline-none focus:border-black"
            />
          </div>
        )}
      </div>
    </div>
  );
}
