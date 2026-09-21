import { apiJson } from "../api";

export type AttributeDataType = "Text" | "Number" | "Boolean";

export type AttributeDefinition = {
  key: string;
  name: string;
  dataType: AttributeDataType;
  isFilterable: boolean;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  attributes: AttributeDefinition[];
};

export type CreateCategoryInput = {
  name: string;
  slug?: string | null;
};

export type UpdateCategoryInput = {
  name: string;
  slug?: string | null;
};

export type CreateAttributeDefinitionInput = {
  key: string;
  name: string;
  dataType: AttributeDataType;
  isFilterable: boolean;
};

export type UpdateAttributeDefinitionInput = {
  name: string;
  dataType: AttributeDataType;
  isFilterable: boolean;
};

const categoryPath = "/api/admin/categories";

function categoryDetailPath(id: string): string {
  return `${categoryPath}/${encodeURIComponent(id)}`;
}

function attributePath(id: string, key: string): string {
  return `${categoryDetailPath(id)}/attributes/${encodeURIComponent(key)}`;
}

function jsonRequest(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

/** Lists active categories through the same-origin administrative BFF. */
export function listCategories(): Promise<Category[]> {
  return apiJson<Category[]>(categoryPath);
}

/** Gets one active category through the same-origin administrative BFF. */
export function getCategory(id: string): Promise<Category> {
  return apiJson<Category>(categoryDetailPath(id));
}

/** Creates a category after the shared CSRF helper prepares the request. */
export function createCategory(input: CreateCategoryInput): Promise<Category> {
  return apiJson<Category>(categoryPath, jsonRequest("POST", input), true);
}

/** Updates a category after the shared CSRF helper prepares the request. */
export function updateCategory(
  id: string,
  input: UpdateCategoryInput,
): Promise<Category> {
  return apiJson<Category>(
    categoryDetailPath(id),
    jsonRequest("PUT", input),
    true,
  );
}

/** Soft-deletes a category after the shared CSRF helper prepares the request. */
export async function deleteCategory(id: string): Promise<void> {
  await apiJson<undefined>(categoryDetailPath(id), { method: "DELETE" }, true);
}

/** Adds an attribute definition owned by a category. */
export function addAttributeDefinition(
  id: string,
  input: CreateAttributeDefinitionInput,
): Promise<Category> {
  return apiJson<Category>(
    `${categoryDetailPath(id)}/attributes`,
    jsonRequest("POST", input),
    true,
  );
}

/** Updates metadata without changing the stable attribute key. */
export function updateAttributeDefinition(
  id: string,
  key: string,
  input: UpdateAttributeDefinitionInput,
): Promise<Category> {
  return apiJson<Category>(
    attributePath(id, key),
    jsonRequest("PUT", input),
    true,
  );
}

/** Removes an attribute definition through its owning category. */
export async function removeAttributeDefinition(
  id: string,
  key: string,
): Promise<void> {
  await apiJson<undefined>(attributePath(id, key), { method: "DELETE" }, true);
}
