
export type PhotoState = "ready" | "uploading" | "success" | "error";

export interface ProductPhotoData {
  id: string; // temp id for new uploads or real id
  secureUrl: string; // or local object URL for preview
  partLabel?: string;
  sortOrder: number;
  state: PhotoState;
  errorMessage?: string;
}

interface ProductPhotoCardProps {
  photo: ProductPhotoData;
  onRemove: (id: string) => void;
  onMoveUp?: (id: string) => void;
  onMoveDown?: (id: string) => void;
  onRetry?: (id: string) => void;
  isFirst: boolean;
  isLast: boolean;
}

export function ProductPhotoCard({ photo, onRemove, onMoveUp, onMoveDown, onRetry, isFirst, isLast }: ProductPhotoCardProps) {
  return (
    <div className="relative border rounded-lg overflow-hidden bg-white group flex flex-col">
      {/* Aspect ratio square for the image area */}
      <div className="relative w-full pb-[100%] bg-gray-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img 
          src={photo.secureUrl} 
          alt={photo.partLabel || "Fotografía del producto"} 
          className="absolute inset-0 w-full h-full object-cover"
        />
        
        {/* Overlays for different states */}
        {photo.state === "uploading" && (
          <div className="absolute inset-0 bg-white/70 flex flex-col items-center justify-center p-4 text-center">
            <div className="w-8 h-8 border-4 border-gray-200 border-t-black rounded-full animate-spin mb-2"></div>
            <span className="text-sm font-medium">Subiendo...</span>
          </div>
        )}
        
        {photo.state === "error" && (
          <div className="absolute inset-0 bg-white/90 flex flex-col items-center justify-center p-4 text-center border-2 border-red-500">
            <span className="text-red-600 mb-2">
              <svg className="w-8 h-8 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
            <span className="text-sm font-medium text-red-600 mb-2">{photo.errorMessage || "Error al subir"}</span>
            {onRetry && (
              <button 
                type="button" 
                onClick={() => onRetry(photo.id)}
                className="text-xs bg-white text-black px-3 py-1 rounded border shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
              >
                Reintentar
              </button>
            )}
          </div>
        )}

        {photo.state === "success" && (
          <div className="absolute top-2 right-2 bg-green-500 text-white rounded-full p-1 shadow-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}

        {/* Action buttons (always visible or on hover for ready/success) */}
        {(photo.state === "ready" || photo.state === "success") && (
          <button
            type="button"
            onClick={() => onRemove(photo.id)}
            className="absolute top-2 right-2 bg-white/90 text-red-600 p-1.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-red-600 shadow-sm"
            aria-label="Eliminar foto"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        )}
      </div>

      {/* Footer info: Order and PartLabel */}
      <div className="p-3 bg-white flex flex-col gap-2 border-t">
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-500 font-medium">Orden: {photo.sortOrder}</span>
          <div className="flex gap-1">
            <button 
              type="button" 
              onClick={() => onMoveDown?.(photo.id)}
              disabled={isFirst || photo.state === "uploading"}
              className="p-1 rounded bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Mover a la izquierda / menor orden"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button 
              type="button" 
              onClick={() => onMoveUp?.(photo.id)}
              disabled={isLast || photo.state === "uploading"}
              className="p-1 rounded bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Mover a la derecha / mayor orden"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
        
        <div>
          <label className="sr-only" htmlFor={`partLabel-${photo.id}`}>Parte (ej. Frontal)</label>
          <input
            id={`partLabel-${photo.id}`}
            type="text"
            placeholder="Ej. Frontal (opcional)"
            defaultValue={photo.partLabel}
            disabled={photo.state === "uploading" || photo.state === "error"}
            className="w-full text-sm border-b border-gray-200 p-1 focus:border-black outline-none bg-transparent"
          />
        </div>
      </div>
    </div>
  );
}
