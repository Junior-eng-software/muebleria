import { Modal } from "../../ui/modal";

interface AttributeDeleteDialogProps {
  isOpen: boolean;
  attributeName: string;
  onConfirm: () => void;
  onCancel: () => void;
  isRemoving?: boolean;
  error?: string;
}

export function AttributeDeleteDialog({
  isOpen,
  attributeName,
  onConfirm,
  onCancel,
  isRemoving,
  error,
}: AttributeDeleteDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title="Retirar atributo"
      description={`¿Estás seguro de que deseas retirar el atributo "${attributeName}" de esta categoría?`}
    >
      <div className="space-y-4 text-sm text-gray-700">
        <p>
          Esta acción retirará la definición del atributo. Los productos que ya
          estén usando este atributo pueden verse afectados.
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
            disabled={isRemoving}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
            disabled={isRemoving}
          >
            {isRemoving ? "Retirando..." : "Sí, retirar atributo"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
