import { describe, expect, it } from "vitest";
import { productSchema, validateProductAttributes } from "./product-schema";
import type { AttributeDefinition } from "./categories";

const definitions: AttributeDefinition[] = [
  { key: "material", name: "Material", dataType: "Text", isFilterable: false },
  { key: "ancho", name: "Ancho", dataType: "Number", isFilterable: false },
  {
    key: "tapizado",
    name: "Tapizado",
    dataType: "Boolean",
    isFilterable: false,
  },
];

describe("Product RHF/Zod schema", () => {
  it("accepts flat typed attributes and omits absent optional keys", () => {
    expect(
      validateProductAttributes(
        { material: "Roble", ancho: 120.5, tapizado: false },
        definitions,
      ),
    ).toEqual({ material: "Roble", ancho: 120.5, tapizado: false });
    expect(validateProductAttributes({}, definitions)).toEqual({});
  });

  it.each([
    [{ ancho: "120" }],
    [{ tapizado: "false" }],
    [{ other: "x" }],
    [{ material: null }],
    [{ material: [] }],
    [[1]],
  ])("rejects wrong type, unknown key or nested value: %j", (attributes) => {
    expect(() => validateProductAttributes(attributes, definitions)).toThrow();
  });

  it("rejects invalid Product fields and disallows permissive primitive coercion", () => {
    expect(
      productSchema.safeParse({
        categoryId: "11111111-1111-4111-8111-111111111111",
        name: "Mesa",
        slug: "Mesa Grande",
        description: "<script>x</script>",
        attributes: { ancho: "120" },
      }).success,
    ).toBe(false);
  });
});
