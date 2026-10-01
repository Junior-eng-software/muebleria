import { NextResponse } from "next/server";

import { proxyBackendRequest } from "../../../../lib/server/backend-proxy";

const productBackendBasePath = "/api/v1/admin/products";

type JsonBodyKind = "product" | "signature" | "photo";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]) {
  return Object.keys(value).every((key) => keys.includes(key));
}

function validPhotoBody(value: unknown, kind: "signature" | "photo") {
  if (!isRecord(value)) return false;

  if (kind === "signature") {
    return (
      hasOnlyKeys(value, ["contentType", "sizeBytes", "fileName"]) &&
      typeof value.contentType === "string" &&
      typeof value.sizeBytes === "number" &&
      (value.fileName === undefined ||
        value.fileName === null ||
        typeof value.fileName === "string")
    );
  }

  return (
    hasOnlyKeys(value, [
      "publicId",
      "secureUrl",
      "version",
      "signature",
      "partLabel",
      "sortOrder",
    ]) &&
    typeof value.publicId === "string" &&
    typeof value.secureUrl === "string" &&
    typeof value.version === "number" &&
    typeof value.signature === "string" &&
    (value.partLabel === undefined ||
      value.partLabel === null ||
      typeof value.partLabel === "string") &&
    typeof value.sortOrder === "number"
  );
}

function noStoreError(status: number, code: string) {
  return NextResponse.json(
    { error: { code } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

/** Fixed API path; dynamic ids are encoded as individual segments. */
export async function proxyProductRequest(
  request: Request,
  pathSegments: readonly string[] = [],
  jsonBodyKind?: JsonBodyKind,
) {
  if (request.method === "DELETE") {
    const body = await request.clone().arrayBuffer();

    if (body.byteLength > 0) {
      return noStoreError(415, "BODY_NOT_ALLOWED");
    }
  }

  if (request.method === "POST" || request.method === "PUT") {
    if (
      !/^application\/json(?:\s*;|$)/i.test(
        request.headers.get("content-type") ?? "",
      )
    ) {
      return noStoreError(415, "JSON_REQUIRED");
    }

    try {
      const body: unknown = await request.clone().json();
      if (
        !isRecord(body) ||
        (jsonBodyKind !== undefined &&
          jsonBodyKind !== "product" &&
          !validPhotoBody(body, jsonBodyKind))
      ) {
        return noStoreError(400, "INVALID_JSON_BODY");
      }
    } catch {
      return noStoreError(400, "INVALID_JSON_BODY");
    }
  }

  let backendPath = [
    productBackendBasePath,
    ...pathSegments.map((segment) => encodeURIComponent(segment)),
  ].join("/");

  if (request.method === "GET" && pathSegments.length === 0) {
    const categoryId = new URL(request.url).searchParams.get("categoryId");
    if (!categoryId?.trim()) {
      return noStoreError(400, "CATEGORY_ID_REQUIRED");
    }
    backendPath += `?${new URLSearchParams({ categoryId })}`;
  }

  try {
    return await proxyBackendRequest(request, backendPath);
  } catch {
    return noStoreError(503, "BACKEND_UNAVAILABLE");
  }
}
