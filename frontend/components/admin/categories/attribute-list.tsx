import { AttributeFormData } from "./attribute-form";

interface AttributeListProps {
  attributes: AttributeFormData[];
  onEditClick: (attribute: AttributeFormData) => void;
  onDeleteClick: (attribute: AttributeFormData) => void;
}

export function AttributeList({ attributes, onEditClick, onDeleteClick }: AttributeListProps) {
  if (attributes.length === 0) {
    return (
      <div className="text-center py-8 border-2 border-dashed rounded-lg text-gray-500 text-sm">
        <p>No hay atributos definidos para esta categoría.</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Vista de escritorio */}
      <div className="hidden md:block overflow-x-auto rounded border">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-gray-50 border-b">
              <th className="p-3 font-medium">Key</th>
              <th className="p-3 font-medium">Nombre</th>
              <th className="p-3 font-medium">Tipo</th>
              <th className="p-3 font-medium">Filtrable</th>
              <th className="p-3 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {attributes.map((attr) => (
              <tr key={attr.key} className="border-b last:border-0 hover:bg-gray-50">
                <td className="p-3 font-mono text-xs text-gray-600">{attr.key}</td>
                <td className="p-3">{attr.name}</td>
                <td className="p-3 text-gray-600">{attr.dataType}</td>
                <td className="p-3 text-gray-600">{attr.isFilterable ? "Sí" : "No"}</td>
                <td className="p-3 text-right space-x-3">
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
      <div className="md:hidden space-y-3">
        {attributes.map((attr) => (
          <div key={attr.key} className="border rounded p-3 text-sm space-y-2 relative">
            <div className="pr-16">
              <div className="font-medium">{attr.name}</div>
              <div className="font-mono text-xs text-gray-500 mt-1">{attr.key}</div>
              <div className="text-gray-600 mt-1">
                {attr.dataType} {attr.isFilterable && "• Filtrable"}
              </div>
            </div>
            <div className="absolute top-3 right-3 flex flex-col gap-2 items-end">
              <button 
                type="button" 
                onClick={() => onEditClick(attr)}
                className="text-black hover:underline text-xs"
              >
                Editar
              </button>
              <button 
                type="button" 
                onClick={() => onDeleteClick(attr)}
                className="text-red-600 hover:underline text-xs"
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
