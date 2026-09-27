import type {
  RegisterProductPhotoRequest,
  UploadSignatureResponse,
} from "./products";

type CloudinaryResponse = {
  public_id?: unknown;
  secure_url?: unknown;
  version?: unknown;
  signature?: unknown;
};

export async function uploadToCloudinary(
  file: File,
  authorization: UploadSignatureResponse,
  partLabel: string | null,
  sortOrder: number,
): Promise<RegisterProductPhotoRequest> {
  const url = new URL(authorization.uploadUrl);
  if (url.protocol !== "https:" || url.hostname !== "api.cloudinary.com") {
    throw new Error("El destino de carga de imágenes no es válido.");
  }
  if (authorization.overwrite !== "false") {
    throw new Error("La autorización de carga no es válida.");
  }

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", authorization.apiKey);
  form.append("timestamp", String(authorization.timestamp));
  form.append("public_id", authorization.publicId);
  form.append("overwrite", authorization.overwrite);
  form.append("signature", authorization.signature);

  const response = await fetch(authorization.uploadUrl, {
    method: "POST",
    body: form,
    credentials: "omit",
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) {
    throw new Error(
      "Cloudinary no pudo recibir la fotografía. Puedes reintentarla.",
    );
  }

  const data = (await response.json()) as CloudinaryResponse;
  if (
    data.public_id !== authorization.publicId ||
    typeof data.secure_url !== "string" ||
    !data.secure_url.startsWith("https://res.cloudinary.com/") ||
    typeof data.version !== "number" ||
    !Number.isSafeInteger(data.version) ||
    data.version <= 0 ||
    typeof data.signature !== "string" ||
    data.signature.length === 0
  ) {
    throw new Error(
      "La respuesta de Cloudinary no contiene metadatos válidos.",
    );
  }

  return {
    publicId: data.public_id,
    secureUrl: data.secure_url,
    version: data.version,
    signature: data.signature,
    partLabel,
    sortOrder,
  };
}
