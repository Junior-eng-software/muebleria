import { Modal } from "../../ui/modal";

interface CategoryDeleteDialogProps {
  isOpen: boolean;
  categoryName: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting?: boolean;
  error?: string;
}

export function CategoryDeleteDialog({
  isOpen,
  categoryName,
  onConfirm,
  onCancel,
  isDeleting,
  error,
}: CategoryDeleteDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title="Eliminar categoría"
      description={`¿Estás seguro de que deseas eliminar la categoría "${categoryName}"?`}
    >
      <div className="space-y-4 text-sm text-gray-700">
        <p>
          Esta acción ocultará la categoría del flujo normal de la aplicación.
          No se eliminarán los datos físicamente, pero la categoría ya no estará
          disponible para su uso.
        </p>

        <p
          role={error ? "alert" : undefined}
          className="min-h-[1.25rem] text-sm text-red-500"
        >
          {error}
        </p>

        <div className="mt-6 flex justify-end gap-3 border-t pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="rounded border px-4 py-2 hover:bg-gray-50"
            disabled={isDeleting}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
            disabled={isDeleting}
          >
            {isDeleting ? "Eliminando..." : "Sí, eliminar categoría"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
