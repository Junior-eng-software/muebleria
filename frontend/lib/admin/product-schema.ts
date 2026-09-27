import { z } from "zod";

import type { AttributeDefinition } from "./categories";

const primitive = z.union([z.string(), z.number().finite(), z.boolean()]);
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const htmlTagPattern = /<[/!]?[A-Za-z][^>]*>/;

export const productSchema = z.object({
  categoryId: z.uuid("Selecciona una categoría válida."),
  name: z.string().trim().min(1, "El nombre es obligatorio.").max(200),
  slug: z
    .string()
    .min(1, "El slug es obligatorio.")
    .max(200)
    .regex(slugPattern, "El slug debe usar minúsculas, números y guiones."),
  description: z.string().refine((value) => !htmlTagPattern.test(value), {
    message: "La descripción debe ser texto plano.",
  }),
  attributes: z.record(z.string(), primitive),
});

export type ProductFormValues = z.infer<typeof productSchema>;

export function validateProductAttributes(
  attributes: unknown,
  definitions: AttributeDefinition[],
): Record<string, string | number | boolean> {
  const allowed = new Map(
    definitions.map((definition) => [definition.key, definition]),
  );
  const shape: Record<string, z.ZodType> = {};
  for (const definition of definitions) {
    shape[definition.key] =
      definition.dataType === "Text"
        ? z.string()
        : definition.dataType === "Number"
          ? z.number().finite()
          : z.boolean();
  }
  if (
    attributes === null ||
    typeof attributes !== "object" ||
    Array.isArray(attributes) ||
    Object.keys(attributes).some((key) => !allowed.has(key))
  ) {
    throw new Error(
      "Los atributos contienen claves o valores no válidos para la categoría.",
    );
  }
  const result = z.strictObject(shape).partial().safeParse(attributes);
  if (!result.success) {
    throw new Error(
      "Revisa los tipos y valores de los atributos de esta categoría.",
    );
  }
  return result.data as Record<string, string | number | boolean>;
}
