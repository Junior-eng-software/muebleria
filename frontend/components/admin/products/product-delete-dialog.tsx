import { Modal } from "../../ui/modal";

interface ProductDeleteDialogProps {
  isOpen: boolean;
  productName: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting?: boolean;
  error?: string;
}

export function ProductDeleteDialog({
  isOpen,
  productName,
  onConfirm,
  onCancel,
  isDeleting,
  error,
}: ProductDeleteDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title="Eliminar producto"
      description={`¿Estás seguro de que deseas eliminar el producto "${productName}"?`}
    >
      <div className="space-y-4 text-sm text-gray-700">
        <p>
          Esta acción ocultará el producto del catálogo y no estará disponible
          para su venta. No se eliminarán los datos físicamente.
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
            className="rounded border px-4 py-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
            disabled={isDeleting}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 disabled:opacity-50"
            disabled={isDeleting}
          >
            {isDeleting ? "Eliminando..." : "Sí, eliminar producto"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
