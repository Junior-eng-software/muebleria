import { AttributeFormData } from "./attribute-form";

interface AttributeListProps {
  attributes: AttributeFormData[];
  onEditClick: (attribute: AttributeFormData) => void;
  onDeleteClick: (attribute: AttributeFormData) => void;
}

export function AttributeList({
  attributes,
  onEditClick,
  onDeleteClick,
}: AttributeListProps) {
  if (attributes.length === 0) {
    return (
      <div className="rounded-lg border-2 border-dashed py-8 text-center text-sm text-gray-500">
        <p>No hay atributos definidos para esta categoría.</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Vista de escritorio */}
      <div className="hidden overflow-x-auto rounded border md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3 font-medium">Key</th>
              <th className="p-3 font-medium">Nombre</th>
              <th className="p-3 font-medium">Tipo</th>
              <th className="p-3 font-medium">Filtrable</th>
              <th className="p-3 text-right font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {attributes.map((attr) => (
              <tr
                key={attr.key}
                className="border-b last:border-0 hover:bg-gray-50"
              >
                <td className="p-3 font-mono text-xs text-gray-600">
                  {attr.key}
                </td>
                <td className="p-3">{attr.name}</td>
                <td className="p-3 text-gray-600">{attr.dataType}</td>
                <td className="p-3 text-gray-600">
                  {attr.isFilterable ? "Sí" : "No"}
                </td>
                <td className="space-x-3 p-3 text-right">
                  <button
                    type="button"
                    onClick={() => onEditClick(attr)}
                    className="text-black hover:underline"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteClick(attr)}
                    className="text-red-600 hover:underline"
                  >
                    Retirar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Vista móvil */}
      <div className="space-y-3 md:hidden">
        {attributes.map((attr) => (
          <div
            key={attr.key}
            className="relative space-y-2 rounded border p-3 text-sm"
          >
            <div className="pr-16">
              <div className="font-medium">{attr.name}</div>
              <div className="mt-1 font-mono text-xs text-gray-500">
                {attr.key}
              </div>
              <div className="mt-1 text-gray-600">
                {attr.dataType} {attr.isFilterable && "• Filtrable"}
              </div>
            </div>
            <div className="absolute right-3 top-3 flex flex-col items-end gap-2">
              <button
                type="button"
                onClick={() => onEditClick(attr)}
                className="text-xs text-black hover:underline"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => onDeleteClick(attr)}
                className="text-xs text-red-600 hover:underline"
              >
                Retirar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
