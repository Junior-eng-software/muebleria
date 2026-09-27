export interface AttributeDefinition {
  key: string;
  name: string;
  dataType: "Text" | "Number" | "Boolean";
}

export interface ProductAttributeValue {
  key: string;
  value: string | number | boolean;
}

interface ProductAttributesSectionProps {
  attributesDef: AttributeDefinition[];
  attributeValues: Record<string, string | number | boolean>;
  onAttributeChange: (
    key: string,
    value: string | number | boolean | undefined,
  ) => void;
  error?: string;
}

export function ProductAttributesSection({
  attributesDef,
  attributeValues,
  onAttributeChange,
  error,
}: ProductAttributesSectionProps) {
  if (!attributesDef || attributesDef.length === 0) {
    return (
      <section className="space-y-4">
        <h2 className="border-b pb-2 text-lg font-medium text-gray-900">
          Atributos del producto
        </h2>
        <div className="rounded-md border border-gray-200 bg-gray-50 p-6 text-center text-sm text-gray-500">
          No hay atributos dinámicos definidos para esta categoría o no se ha
          seleccionado ninguna categoría.
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <h2 className="border-b pb-2 text-lg font-medium text-gray-900">
        Atributos del producto
      </h2>

      <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
        {attributesDef.map((attr) => (
          <div key={attr.key}>
            <label
              htmlFor={`attr-${attr.key}`}
              className="mb-1 block text-sm font-medium text-gray-900"
            >
              {attr.name}{" "}
              <span className="ml-1 text-xs font-normal text-gray-400">
                ({attr.dataType})
              </span>
            </label>

            {attr.dataType === "Text" && (
              <input
                id={`attr-${attr.key}`}
                name={`attr_${attr.key}`}
                type="text"
                value={
                  typeof attributeValues[attr.key] === "string"
                    ? (attributeValues[attr.key] as string)
                    : ""
                }
                onChange={(e) => onAttributeChange(attr.key, e.target.value)}
                className="w-full rounded-md border p-2 outline-none focus:ring-2 focus:ring-black"
                aria-describedby={`attr-${attr.key}-error`}
              />
            )}

            {attr.dataType === "Number" && (
              <input
                id={`attr-${attr.key}`}
                name={`attr_${attr.key}`}
                type="number"
                step="any"
                value={
                  typeof attributeValues[attr.key] === "number"
                    ? (attributeValues[attr.key] as number)
                    : ""
                }
                onChange={(e) =>
                  onAttributeChange(
                    attr.key,
                    e.target.value === "" ? undefined : e.target.valueAsNumber,
                  )
                }
                className="w-full rounded-md border p-2 outline-none focus:ring-2 focus:ring-black"
                aria-describedby={`attr-${attr.key}-error`}
              />
            )}

            {attr.dataType === "Boolean" && (
              <div className="flex h-10 items-center">
                <input
                  id={`attr-${attr.key}`}
                  name={`attr_${attr.key}`}
                  type="checkbox"
                  value="true"
                  checked={attributeValues[attr.key] === true}
                  onChange={(e) =>
                    onAttributeChange(attr.key, e.target.checked)
                  }
                  className="h-4 w-4 rounded border-gray-300 focus:ring-black"
                  aria-describedby={`attr-${attr.key}-error`}
                />
                <span className="ml-2 text-sm text-gray-600">Sí / No</span>
              </div>
            )}

            <p
              id={`attr-${attr.key}-error`}
              className="mt-1 min-h-[1.25rem] text-sm text-red-500"
            ></p>
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
