"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const kebabCasePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const attributeSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, "La key es obligatoria.")
    .max(100, "La key no puede superar los 100 caracteres.")
    .refine(
      (value) => kebabCasePattern.test(value),
      "La key debe usar minúsculas, números y guiones.",
    ),
  name: z
    .string()
    .trim()
    .min(1, "El nombre es obligatorio.")
    .max(200, "El nombre no puede superar los 200 caracteres."),
  dataType: z.enum(["Text", "Number", "Boolean"]),
  isFilterable: z.boolean(),
});

export type AttributeFormData = z.infer<typeof attributeSchema>;

interface AttributeFormProps {
  initialData?: AttributeFormData;
  onSubmit: (data: AttributeFormData) => Promise<void>;
  onCancel: () => void;
  isSubmitting?: boolean;
  isEditing?: boolean;
  requestError?: string;
  fieldErrors?: Partial<Record<keyof AttributeFormData, string>>;
}

export function AttributeForm({
  initialData,
  onSubmit,
  onCancel,
  isSubmitting: isSubmittingOverride,
  isEditing,
  requestError,
  fieldErrors,
}: AttributeFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AttributeFormData>({
    resolver: zodResolver(attributeSchema),
    defaultValues: initialData ?? {
      key: "",
      name: "",
      dataType: "Text",
      isFilterable: false,
    },
  });

  const initialKey = initialData?.key ?? "";
  const initialName = initialData?.name ?? "";
  const initialDataType = initialData?.dataType ?? "Text";
  const initialIsFilterable = initialData?.isFilterable ?? false;

  useEffect(() => {
    reset({
      key: initialKey,
      name: initialName,
      dataType: initialDataType,
      isFilterable: initialIsFilterable,
    });
  }, [initialDataType, initialIsFilterable, initialKey, initialName, reset]);

  const submitting = isSubmitting || Boolean(isSubmittingOverride);
  const keyError = errors.key?.message ?? fieldErrors?.key;
  const nameError = errors.name?.message ?? fieldErrors?.name;
  const dataTypeError = errors.dataType?.message ?? fieldErrors?.dataType;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div>
        <label htmlFor="attr-key" className="mb-1 block text-sm font-medium">
          Key (Identificador estable)
        </label>
        <input
          id="attr-key"
          type="text"
          readOnly={isEditing}
          disabled={isEditing}
          aria-invalid={Boolean(keyError)}
          aria-describedby="attr-key-error"
          className={`w-full rounded border p-2 outline-none focus:ring-2 focus:ring-black ${isEditing ? "bg-gray-100 text-gray-500" : ""}`}
          {...register("key")}
        />
        <p
          id="attr-key-error"
          role={keyError ? "alert" : undefined}
          className="mt-1 min-h-[1.25rem] text-sm text-red-500"
        >
          {keyError}
        </p>
      </div>

      <div>
        <label htmlFor="attr-name" className="mb-1 block text-sm font-medium">
          Nombre (Visible para el usuario)
        </label>
        <input
          id="attr-name"
          type="text"
          aria-invalid={Boolean(nameError)}
          aria-describedby="attr-name-error"
          className="w-full rounded border p-2 outline-none focus:ring-2 focus:ring-black"
          {...register("name")}
        />
        <p
          id="attr-name-error"
          role={nameError ? "alert" : undefined}
          className="mt-1 min-h-[1.25rem] text-sm text-red-500"
        >
          {nameError}
        </p>
      </div>

      <div>
        <label
          htmlFor="attr-datatype"
          className="mb-1 block text-sm font-medium"
        >
          Tipo de dato
        </label>
        <select
          id="attr-datatype"
          aria-invalid={Boolean(dataTypeError)}
          aria-describedby="attr-datatype-error"
          className="w-full rounded border bg-white p-2 outline-none focus:ring-2 focus:ring-black"
          {...register("dataType")}
        >
          <option value="Text">Texto</option>
          <option value="Number">Número</option>
          <option value="Boolean">Booleano</option>
        </select>
        <p
          id="attr-datatype-error"
          role={dataTypeError ? "alert" : undefined}
          className="mt-1 min-h-[1.25rem] text-sm text-red-500"
        >
          {dataTypeError}
        </p>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <input
          id="attr-filterable"
          type="checkbox"
          className="h-4 w-4 rounded border-gray-300 focus:ring-black"
          {...register("isFilterable")}
        />
        <label htmlFor="attr-filterable" className="text-sm font-medium">
          Es filtrable (Se usará como filtro en el catálogo)
        </label>
      </div>

      {requestError && (
        <p role="alert" className="text-sm text-red-600">
          {requestError}
        </p>
      )}

      <div className="flex justify-end gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="rounded border px-4 py-2 hover:bg-gray-50"
          disabled={submitting}
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-black px-4 py-2 text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {submitting ? "Guardando..." : "Guardar atributo"}
        </button>
      </div>
    </form>
  );
}
