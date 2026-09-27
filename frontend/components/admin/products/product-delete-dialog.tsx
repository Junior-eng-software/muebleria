import { Modal } from "../../ui/modal";

interface ProductDeleteDialogProps {
  isOpen: boolean;
  productName: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting?: boolean;
}

export function ProductDeleteDialog({ isOpen, productName, onConfirm, onCancel, isDeleting }: ProductDeleteDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title="Eliminar producto"
      description={`¿Estás seguro de que deseas eliminar el producto "${productName}"?`}
    >
      <div className="space-y-4 text-sm text-gray-700">
        <p>
          Esta acción ocultará el producto del catálogo y no estará disponible para su venta.
          No se eliminarán los datos físicamente.
        </p>
        
        {/* Espacio para error visual */}
        <p className="text-red-500 text-sm min-h-[1.25rem]"></p>

        <div className="flex justify-end gap-3 pt-4 border-t mt-6">
          <button 
            type="button" 
            onClick={onCancel}
            className="px-4 py-2 border rounded hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
            disabled={isDeleting}
          >
            Cancelar
          </button>
          <button 
            type="button" 
            onClick={onConfirm}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2"
            disabled={isDeleting}
          >
            {isDeleting ? "Eliminando..." : "Sí, eliminar producto"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
