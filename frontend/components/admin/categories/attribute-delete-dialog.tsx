import { Modal } from "../../ui/modal";

interface AttributeDeleteDialogProps {
  isOpen: boolean;
  attributeName: string;
  onConfirm: () => void;
  onCancel: () => void;
  isRemoving?: boolean;
}

export function AttributeDeleteDialog({ isOpen, attributeName, onConfirm, onCancel, isRemoving }: AttributeDeleteDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title="Retirar atributo"
      description={`¿Estás seguro de que deseas retirar el atributo "${attributeName}" de esta categoría?`}
    >
      <div className="space-y-4 text-sm text-gray-700">
        <p>
          Esta acción retirará la definición del atributo. 
          Los productos que ya estén usando este atributo pueden verse afectados.
        </p>
        
        {/* Espacio para error visual de conflicto en el futuro */}
        <p className="text-red-500 text-sm min-h-[1.25rem]"></p>

        <div className="flex justify-end gap-3 pt-4 border-t mt-6">
          <button 
            type="button" 
            onClick={onCancel}
            className="px-4 py-2 border rounded hover:bg-gray-50"
            disabled={isRemoving}
          >
            Cancelar
          </button>
          <button 
            type="button" 
            onClick={onConfirm}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
            disabled={isRemoving}
          >
            {isRemoving ? "Retirando..." : "Sí, retirar atributo"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
