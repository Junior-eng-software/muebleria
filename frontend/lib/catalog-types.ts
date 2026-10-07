export interface CatalogFilterDefinition {
  key: string;
  name: string;
  dataType: "Text" | "Number" | "Boolean";
}

export interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
  filters: CatalogFilterDefinition[];
}

export interface CatalogProduct {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  attributes: Record<string, string | number | boolean>;
}

export interface CatalogPageResponse {
  items: CatalogProduct[];
  nextCursor: string | null;
}

export interface CatalogProductPhoto {
  id: string;
  url: string;
  partLabel: string | null;
  sortOrder: number;
}

export interface CatalogProductDetail extends CatalogProduct {
  photos: CatalogProductPhoto[];
}

// Numbers remain strings: converting to JS Number could lose decimal precision.
export type CatalogFilterValues = Record<string, string | boolean | undefined>;
