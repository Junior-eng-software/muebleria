import { ApiError, apiJson } from "../api";

export type ProductAttributes = Record<string, string | number | boolean>;

export type Product = {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  attributes: ProductAttributes;
};

export type CreateProductInput = Omit<Product, "id">;
export type UpdateProductInput = CreateProductInput;

export type ProductPhoto = {
  id: string;
  productId: string;
  secureUrl: string;
  publicId: string;
  partLabel: string | null;
  sortOrder: number;
};

export type UploadSignatureRequest = {
  contentType: string;
  sizeBytes: number;
  fileName: string | null;
};

export type UploadSignatureResponse = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  publicId: string;
  overwrite: string;
  signature: string;
  uploadUrl: string;
};

export type RegisterProductPhotoRequest = {
  publicId: string;
  secureUrl: string;
  version: number;
  signature: string;
  partLabel: string | null;
  sortOrder: number;
};

const productPath = "/api/admin/products";

function detailPath(productId: string) {
  return `${productPath}/${encodeURIComponent(productId)}`;
}

function photosPath(productId: string) {
  return `${detailPath(productId)}/photos`;
}

function jsonRequest(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export function listProducts(categoryId: string): Promise<Product[]> {
  if (!categoryId?.trim()) {
    return Promise.reject(new ApiError(400, "categoryId is required."));
  }
  return apiJson<Product[]>(`${productPath}?${new URLSearchParams({ categoryId })}`);
}

export function getProduct(productId: string): Promise<Product> {
  return apiJson<Product>(detailPath(productId));
}

export function createProduct(input: CreateProductInput): Promise<Product> {
  return apiJson<Product>(productPath, jsonRequest("POST", input), true);
}

export function updateProduct(
  productId: string,
  input: UpdateProductInput,
): Promise<Product> {
  return apiJson<Product>(
    detailPath(productId),
    jsonRequest("PUT", input),
    true,
  );
}

export async function deleteProduct(productId: string): Promise<void> {
  await apiJson<undefined>(detailPath(productId), { method: "DELETE" }, true);
}

export function getUploadSignature(
  productId: string,
  input: UploadSignatureRequest,
): Promise<UploadSignatureResponse> {
  return apiJson<UploadSignatureResponse>(
    `${photosPath(productId)}/upload-signature`,
    jsonRequest("POST", input),
    true,
  );
}

/** Call only after the browser has uploaded the file directly to Cloudinary. */
export function registerProductPhoto(
  productId: string,
  input: RegisterProductPhotoRequest,
): Promise<ProductPhoto> {
  return apiJson<ProductPhoto>(
    photosPath(productId),
    jsonRequest("POST", input),
    true,
  );
}

export function listProductPhotos(productId: string): Promise<ProductPhoto[]> {
  return apiJson<ProductPhoto[]>(photosPath(productId));
}

export async function deleteProductPhoto(
  productId: string,
  photoId: string,
): Promise<void> {
  await apiJson<undefined>(
    `${photosPath(productId)}/${encodeURIComponent(photoId)}`,
    { method: "DELETE" },
    true,
  );
}
