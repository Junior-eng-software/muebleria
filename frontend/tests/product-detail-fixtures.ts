/** Test-only public DTO fixtures retained from 16B; never imported by runtime. */

import type { CatalogProductDetail as ProductDetailData } from "../lib/catalog-types";

// —— Producto A: 4 fotos, partLabels mixtos, atributos variados ——
export const productDetailA: ProductDetailData = {
  id: "pd-1",
  categoryId: "cat-1",
  name: "Mesa de comedor Raíces",
  slug: "mesa-comedor-raices",
  description:
    "Mesa artesanal de madera maciza con acabado natural.\n\nDiseñada para reunir a la familia, cada pieza conserva las vetas únicas del roble seleccionado a mano. Base de hierro forjado con pátina envejecida.",
  attributes: {
    material: "Roble",
    ancho: 180,
    extensible: false,
  },
  photos: [
    {
      id: "ph-1",
      url: "https://res.cloudinary.com/demo/image/upload/product-1.jpg",
      partLabel: "Vista frontal",
      sortOrder: 0,
    },
    {
      id: "ph-2",
      url: "https://res.cloudinary.com/demo/image/upload/product-2.jpg",
      partLabel: "Espaldar",
      sortOrder: 1,
    },
    {
      id: "ph-3",
      url: "https://res.cloudinary.com/demo/image/upload/product-3.jpg",
      partLabel: null,
      sortOrder: 2,
    },
    {
      id: "ph-4",
      url: "https://res.cloudinary.com/demo/image/upload/product-4.jpg",
      partLabel: "Detalle del acabado",
      sortOrder: 3,
    },
  ],
};

// —— Producto B: 1 foto, sin partLabel ——
export const productDetailB: ProductDetailData = {
  id: "pd-2",
  categoryId: "cat-2",
  name: "Silla Artesano",
  slug: "silla-artesano",
  description: "Silla de respaldo alto con tapizado artesanal en lino crudo.",
  attributes: {
    material: "Pino",
    tapizada: true,
  },
  photos: [
    {
      id: "ph-5",
      url: "https://res.cloudinary.com/demo/image/upload/product-5.jpg",
      partLabel: null,
      sortOrder: 0,
    },
  ],
};

// —— Producto C: 0 fotos ——
export const productDetailC: ProductDetailData = {
  id: "pd-3",
  categoryId: "cat-3",
  name: "Estante Horizonte",
  slug: "estante-horizonte",
  description:
    "Estante modular de pared en madera de fresno y herrajes ocultos.",
  attributes: {
    material: "Fresno",
    modular: true,
    niveles: 5,
  },
  photos: [],
};
