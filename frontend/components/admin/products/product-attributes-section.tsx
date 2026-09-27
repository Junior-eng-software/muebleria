export interface AttributeDefinition {
  key: string;
  name: string;
  dataType: "Text" | "Number" | "Boolean";
}

export interface ProductAttributeValue {
  key: string;
  value: string;
}

interface ProductAttributesSectionProps {
  attributesDef: AttributeDefinition[];
  initialValues?: ProductAttributeValue[];
  categoryChangedWarning?: boolean;
}

export function ProductAttributesSection({ attributesDef, initialValues, categoryChangedWarning }: ProductAttributesSectionProps) {
  if (!attributesDef || attributesDef.length === 0) {
    return (
      <section className="space-y-4">
        <h2 className="text-lg font-medium text-gray-900 border-b pb-2">Atributos del producto</h2>
        <div className="bg-gray-50 border border-gray-200 rounded-md p-6 text-center text-gray-500 text-sm">
          No hay atributos dinámicos definidos para esta categoría o no se ha seleccionado ninguna categoría.
        </div>
      </section>
    );
  }

  const getValue = (key: string) => {
    return initialValues?.find(v => v.key === key)?.value || "";
  };

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-medium text-gray-900 border-b pb-2">Atributos del producto</h2>
      
      {categoryChangedWarning && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-3 rounded-md text-sm mb-4">
          Has cambiado la categoría. Al guardar, los atributos anteriores que no pertenezcan a la nueva categoría se perderán.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
        {attributesDef.map((attr) => (
          <div key={attr.key}>
            <label htmlFor={`attr-${attr.key}`} className="block text-sm font-medium text-gray-900 mb-1">
              {attr.name} <span className="text-gray-400 font-normal text-xs ml-1">({attr.dataType})</span>
            </label>
            
            {attr.dataType === "Text" && (
              <input
                id={`attr-${attr.key}`}
                name={`attr_${attr.key}`}
                type="text"
                defaultValue={getValue(attr.key)}
                className="w-full border rounded-md p-2 focus:ring-2 focus:ring-black outline-none"
                aria-describedby={`attr-${attr.key}-error`}
              />
            )}

            {attr.dataType === "Number" && (
              <input
                id={`attr-${attr.key}`}
                name={`attr_${attr.key}`}
                type="number"
                step="any"
                defaultValue={getValue(attr.key)}
                className="w-full border rounded-md p-2 focus:ring-2 focus:ring-black outline-none"
                aria-describedby={`attr-${attr.key}-error`}
              />
            )}

            {attr.dataType === "Boolean" && (
              <div className="flex items-center h-10">
                <input
                  id={`attr-${attr.key}`}
                  name={`attr_${attr.key}`}
                  type="checkbox"
                  value="true"
                  defaultChecked={getValue(attr.key) === "true"}
                  className="h-4 w-4 rounded border-gray-300 focus:ring-black"
                  aria-describedby={`attr-${attr.key}-error`}
                />
                <span className="ml-2 text-sm text-gray-600">Sí / No</span>
              </div>
            )}
            
            <p id={`attr-${attr.key}-error`} className="text-red-500 text-sm min-h-[1.25rem] mt-1"></p>
          </div>
        ))}
      </div>
    </section>
  );
}
