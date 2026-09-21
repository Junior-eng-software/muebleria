import { FormEvent } from "react";

export interface AttributeFormData {
  key: string;
  name: string;
  dataType: "Text" | "Number" | "Boolean";
  isFilterable: boolean;
}

interface AttributeFormProps {
  initialData?: AttributeFormData;
  onSubmit: (data: AttributeFormData) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
  isEditing?: boolean;
}

export function AttributeForm({ initialData, onSubmit, onCancel, isSubmitting, isEditing }: AttributeFormProps) {
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    onSubmit({
      key: isEditing ? (initialData?.key || "") : (formData.get("key") as string),
      name: formData.get("name") as string,
      dataType: formData.get("dataType") as "Text" | "Number" | "Boolean",
      isFilterable: formData.get("isFilterable") === "true",
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="attr-key" className="block text-sm font-medium mb-1">Key (Identificador estable)</label>
        <input
          id="attr-key"
          name="key"
          type="text"
          defaultValue={initialData?.key}
          readOnly={isEditing}
          disabled={isEditing}
          className={`w-full border rounded p-2 focus:ring-2 focus:ring-black outline-none ${isEditing ? 'bg-gray-100 text-gray-500' : ''}`}
          aria-describedby="attr-key-error"
        />
        <p id="attr-key-error" className="text-red-500 text-sm min-h-[1.25rem] mt-1"></p>
      </div>

      <div>
        <label htmlFor="attr-name" className="block text-sm font-medium mb-1">Nombre (Visible para el usuario)</label>
        <input
          id="attr-name"
          name="name"
          type="text"
          defaultValue={initialData?.name}
          className="w-full border rounded p-2 focus:ring-2 focus:ring-black outline-none"
          aria-describedby="attr-name-error"
        />
        <p id="attr-name-error" className="text-red-500 text-sm min-h-[1.25rem] mt-1"></p>
      </div>

      <div>
        <label htmlFor="attr-datatype" className="block text-sm font-medium mb-1">Tipo de dato</label>
        <select
          id="attr-datatype"
          name="dataType"
          defaultValue={initialData?.dataType || "Text"}
          className="w-full border rounded p-2 focus:ring-2 focus:ring-black outline-none bg-white"
          aria-describedby="attr-datatype-error"
        >
          <option value="Text">Texto</option>
          <option value="Number">Número</option>
          <option value="Boolean">Booleano</option>
        </select>
        <p id="attr-datatype-error" className="text-red-500 text-sm min-h-[1.25rem] mt-1"></p>
      </div>

      <div className="flex items-center gap-2 mt-2">
        <input
          id="attr-filterable"
          name="isFilterable"
          type="checkbox"
          value="true"
          defaultChecked={initialData?.isFilterable}
          className="h-4 w-4 rounded border-gray-300 focus:ring-black"
        />
        <label htmlFor="attr-filterable" className="text-sm font-medium">
          Es filtrable (Se usará como filtro en el catálogo)
        </label>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <button 
          type="button" 
          onClick={onCancel}
          className="px-4 py-2 border rounded hover:bg-gray-50"
          disabled={isSubmitting}
        >
          Cancelar
        </button>
        <button 
          type="submit" 
          disabled={isSubmitting}
          className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800 disabled:opacity-50"
        >
          {isSubmitting ? "Guardando..." : "Guardar atributo"}
        </button>
      </div>
    </form>
  );
}
