import type { CatalogCategory, CatalogProduct } from "../lib/catalog-types";

// Presentation fixtures only; never imported by runtime catalog code.
export const catalogCategories: CatalogCategory[] = [
  {
    id: "cat-1",
    name: "Mesas",
    slug: "mesas",
    filters: [
      { key: "material", name: "Material", dataType: "Text" },
      { key: "ancho", name: "Ancho (cm)", dataType: "Number" },
      { key: "extensible", name: "Extensible", dataType: "Boolean" },
    ],
  },
  {
    id: "cat-2",
    name: "Sillas",
    slug: "sillas",
    filters: [{ key: "tapizada", name: "Tapizada", dataType: "Boolean" }],
  },
  { id: "cat-3", name: "Estantes", slug: "estantes", filters: [] },
];
export const catalogProducts: CatalogProduct[] = [
  {
    id: "prod-1",
    name: "Mesa de comedor Raíces",
    slug: "mesa-comedor-raices",
    description: "Mesa artesanal de madera maciza con acabado natural.",
    categoryId: "cat-1",
    attributes: { material: "Madera", ancho: 180, extensible: false },
  },
];
