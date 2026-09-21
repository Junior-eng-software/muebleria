import { Modal } from "../../ui/modal";

interface CategoryDeleteDialogProps {
  isOpen: boolean;
  categoryName: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting?: boolean;
}

export function CategoryDeleteDialog({ isOpen, categoryName, onConfirm, onCancel, isDeleting }: CategoryDeleteDialogProps) {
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
          No se eliminarán los datos físicamente, pero la categoría ya no estará disponible para su uso.
        </p>
        
        {/* Espacio para error visual */}
        <p className="text-red-500 text-sm min-h-[1.25rem]"></p>

        <div className="flex justify-end gap-3 pt-4 border-t mt-6">
          <button 
            type="button" 
            onClick={onCancel}
            className="px-4 py-2 border rounded hover:bg-gray-50"
            disabled={isDeleting}
          >
            Cancelar
          </button>
          <button 
            type="button" 
            onClick={onConfirm}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
            disabled={isDeleting}
          >
            {isDeleting ? "Eliminando..." : "Sí, eliminar categoría"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
