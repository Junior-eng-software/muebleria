import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
} from "../../../../lib/csrf-constants";
import { createCsrfToken } from "../../../../lib/server/csrf";
import { middleware } from "../../../../middleware";
import { GET as listProducts, POST as createProduct } from "./route";
import {
  DELETE as deleteProduct,
  GET as getProduct,
  PUT as updateProduct,
} from "./[productId]/route";
import {
  GET as listPhotos,
  POST as registerPhoto,
} from "./[productId]/photos/route";
import { POST as signUpload } from "./[productId]/photos/upload-signature/route";
import { DELETE as deletePhoto } from "./[productId]/photos/[photoId]/route";

const base = "http://localhost:3000/api/admin/products";
const productId = "product-id";
const categoryId = "11111111-1111-4111-8111-111111111111";
const listQuery = `?categoryId=${categoryId}`;
const productContext = { params: { productId } };
const photoContext = { params: { productId, photoId: "photo-id" } };

function reply(status: number, body: unknown = {}) {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers:
      status === 204 ? undefined : { "content-type": "application/json" },
  });
}

function request(
  path: string,
  method = "GET",
  body?: unknown,
  contentType = "application/json",
) {
  return new Request(`${base}${path}`, {
    method,
    headers: {
      cookie: "muebleria_access=access; muebleria_csrf=csrf; unrelated=value",
      ...(body === undefined ? {} : { "content-type": contentType }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function sent() {
  return vi.mocked(fetch).mock.calls.map(([url, init]) => ({
    url: String(url),
    init: init as RequestInit,
  }));
}

describe("product and photo administration BFF", () => {
  beforeEach(() => {
    vi.stubEnv("BACKEND_API_URL", "http://localhost:5223");
    vi.stubEnv("CSRF_SECRET", "test-csrf-secret-with-at-least-32-bytes-long");
    vi.stubGlobal("fetch", vi.fn());
  });

  it("proxies product list/detail and preserves an anonymous 401", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(reply(200, []))
      .mockResolvedValueOnce(reply(200, { id: productId }))
      .mockResolvedValueOnce(reply(401));
    expect((await listProducts(request(listQuery))).status).toBe(200);
    expect(
      (await getProduct(request(`/${productId}`), productContext)).status,
    ).toBe(200);
    expect((await listProducts(request(listQuery))).status).toBe(401);
    expect(sent().map(({ url }) => url)).toEqual([
      `http://localhost:5223/api/v1/admin/products${listQuery}`,
      "http://localhost:5223/api/v1/admin/products/product-id",
      `http://localhost:5223/api/v1/admin/products${listQuery}`,
    ]);
    expect(new Headers(sent()[0].init.headers).get("cookie")).toBe(
      "muebleria_access=access",
    );
    expect(sent()[0].init.cache).toBe("no-store");
  });

  it.each(["", "?categoryId=", "?categoryId=%20"])(
    "rejects a missing category before any upstream list: %j",
    async (query) => {
      const response = await listProducts(request(query));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: { code: "CATEGORY_ID_REQUIRED" } });
      expect(response.headers.get("cache-control")).toContain("no-store");
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it.each([200, 400, 404, 401])("preserves filtered list %i and forwards only categoryId", async (status) => {
    const body = status === 200 ? [] : { error: "unavailable" };
    vi.mocked(fetch).mockResolvedValueOnce(reply(status, body));
    const response = await listProducts(
      request(`${listQuery}&material=oak&isFilterable=true&attributes.weight=12`),
    );

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual(body);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(sent()).toHaveLength(1);
    expect(sent()[0].url).toBe(`http://localhost:5223/api/v1/admin/products${listQuery}`);
    expect(new Headers(sent()[0].init.headers).get("cookie")).toBe("muebleria_access=access");
    expect(sent()[0].init.cache).toBe("no-store");
  });

  it("delegates malformed categoryId to backend binding and preserves its 400", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(reply(400));
    const response = await listProducts(request("?categoryId=not-a-guid"));
    expect(response.status).toBe(400);
    expect(sent()[0].url).toBe("http://localhost:5223/api/v1/admin/products?categoryId=not-a-guid");
  });

  it("allows the filtered GET through middleware without write CSRF", async () => {
    const response = await middleware(new NextRequest(`${base}${listQuery}`, { method: "GET" }));
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("preserves product create/update JSON primitive types, statuses and delete 204", async () => {
    const body = {
      categoryId: "category-id",
      name: "Mesa",
      slug: "mesa",
      description: "",
      attributes: { color: "123", width: 123, available: true },
    };
    vi.mocked(fetch)
      .mockResolvedValueOnce(reply(201, { id: productId }))
      .mockResolvedValueOnce(reply(200, { id: productId }))
      .mockResolvedValueOnce(reply(204));
    expect((await createProduct(request("", "POST", body))).status).toBe(201);
    expect(
      (
        await updateProduct(
          request(`/${productId}`, "PUT", body),
          productContext,
        )
      ).status,
    ).toBe(200);
    expect(
      (await deleteProduct(request(`/${productId}`, "DELETE"), productContext))
        .status,
    ).toBe(204);
    expect(sent().map(({ init }) => init.method)).toEqual([
      "POST",
      "PUT",
      "DELETE",
    ]);
    expect(JSON.parse(String(sent()[1].init.body)).attributes).toEqual(
      body.attributes,
    );
  });

  it("preserves backend validation, conflict and unavailable statuses", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(reply(400, { errors: { Name: ["Required"] } }))
      .mockResolvedValueOnce(reply(409, { error: "duplicate" }))
      .mockRejectedValueOnce(new Error("offline"));
    const body = { attributes: {} };
    const invalid = await createProduct(request("", "POST", body));
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({ errors: { Name: ["Required"] } });
    expect((await createProduct(request("", "POST", body))).status).toBe(409);
    expect((await listProducts(request(listQuery))).status).toBe(503);
  });

  it("requires a matching signed CSRF cookie and header on each write", async () => {
    const paths = [
      "",
      `/${productId}`,
      `/${productId}/photos`,
      `/${productId}/photos/upload-signature`,
      `/${productId}/photos/photo-id`,
    ];
    for (const path of paths) {
      const method =
        path === `/${productId}`
          ? "PUT"
          : path.endsWith("photo-id")
            ? "DELETE"
            : "POST";
      const blocked = await middleware(
        new NextRequest(`${base}${path}`, {
          method,
          headers: { cookie: "muebleria_access=access" },
        }),
      );
      expect(blocked.status).toBe(403);
    }
    const token = await createCsrfToken("access");
    const allowed = await middleware(
      new NextRequest(base, {
        method: "POST",
        headers: {
          cookie: `muebleria_access=access; ${CSRF_COOKIE_NAME}=${token}`,
          [CSRF_HEADER_NAME]: token,
        },
      }),
    );
    expect(allowed.headers.get("x-middleware-next")).toBe("1");
    const allowedDelete = await middleware(
      new NextRequest(`${base}/${productId}/photos/photo-id`, {
        method: "DELETE",
        headers: {
          cookie: `muebleria_access=access; ${CSRF_COOKIE_NAME}=${token}`,
          [CSRF_HEADER_NAME]: token,
        },
      }),
    );
    expect(allowedDelete.headers.get("x-middleware-next")).toBe("1");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects an anonymous signature request before the backend call", async () => {
    const response = await middleware(
      new NextRequest(`${base}/${productId}/photos/upload-signature`, {
        method: "POST",
      }),
    );
    expect(response.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("proxies a signed authorization without caching or exposing a secret", async () => {
    const authorization = {
      cloudName: "demo",
      apiKey: "public-key",
      timestamp: 123,
      publicId: "products/p1",
      overwrite: "false",
      signature: "signed",
      uploadUrl: "https://api.cloudinary.com/v1_1/demo/image/upload",
    };
    vi.mocked(fetch).mockResolvedValueOnce(reply(200, authorization));
    const response = await signUpload(
      request(`/${productId}/photos/upload-signature`, "POST", {
        contentType: "image/jpeg",
        sizeBytes: 1024,
        fileName: "chair.jpg",
      }),
      productContext,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(authorization);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(sent()[0].url).toBe(
      "http://localhost:5223/api/v1/admin/products/product-id/photos/upload-signature",
    );
    expect(JSON.stringify(authorization)).not.toContain("apiSecret");
  });

  it("rejects multipart, image fields, and malformed JSON before contacting backend", async () => {
    const multipart = new Request(
      `${base}/${productId}/photos/upload-signature`,
      {
        method: "POST",
        body: new FormData(),
      },
    );
    expect((await signUpload(multipart, productContext)).status).toBe(415);
    expect(
      (
        await registerPhoto(
          request(`/${productId}/photos`, "POST", { file: "base64" }),
          productContext,
        )
      ).status,
    ).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects a binary body on photo delete", async () => {
    const binaryDelete = new Request(`${base}/${productId}/photos/photo-id`, {
      method: "DELETE",
      body: new Blob(["image-data"], { type: "image/jpeg" }),
    });
    expect((await deletePhoto(binaryDelete, photoContext)).status).toBe(415);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("accepts a Fetch DELETE stream with zero bytes and forwards no body", async () => {
    const emptyDelete = new Request(`${base}/${productId}/photos/photo-id`, {
      method: "DELETE",
      headers: { cookie: "muebleria_access=access" },
      body: "",
    });
    expect(emptyDelete.body).not.toBeNull();
    expect((await emptyDelete.clone().arrayBuffer()).byteLength).toBe(0);
    vi.mocked(fetch).mockResolvedValueOnce(reply(204));

    const response = await deletePhoto(emptyDelete, photoContext);

    expect(response.status).toBe(204);
    expect(sent()).toHaveLength(1);
    expect(sent()[0].init.body).toBeUndefined();
    expect(new Request(sent()[0].url, sent()[0].init).headers.has("content-type")).toBe(false);
  });

  it("rejects a Fetch DELETE stream with real bytes before contacting backend", async () => {
    const nonemptyDelete = new Request(`${base}/${productId}/photos/photo-id`, {
      method: "DELETE",
      body: "unexpected payload",
    });
    expect(nonemptyDelete.body).not.toBeNull();

    const response = await deletePhoto(nonemptyDelete, photoContext);

    expect(response.status).toBe(415);
    expect(await response.json()).toEqual({ error: { code: "BODY_NOT_ALLOWED" } });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("passes photo registration metadata unchanged and preserves 201, 200, 400, 409 and 503", async () => {
    const metadata = {
      publicId: "products/p1",
      secureUrl: "https://res.cloudinary.com/demo/image/upload/p1.jpg",
      version: 12,
      signature: "signed",
      partLabel: null,
      sortOrder: 0,
    };
    for (const status of [201, 200, 400, 409, 503]) {
      vi.mocked(fetch).mockResolvedValueOnce(reply(status, { id: "photo-id" }));
      expect(
        (
          await registerPhoto(
            request(`/${productId}/photos`, "POST", metadata),
            productContext,
          )
        ).status,
      ).toBe(status);
    }
    expect(sent()).toHaveLength(5);
    for (const { url, init } of sent()) {
      expect(url).toBe(
        "http://localhost:5223/api/v1/admin/products/product-id/photos",
      );
      expect(JSON.parse(String(init.body))).toEqual(metadata);
    }
  });

  it("lists active photos through backend and delegates soft delete without Cloudinary calls", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(reply(200, []))
      .mockResolvedValueOnce(reply(204));
    expect(
      (await listPhotos(request(`/${productId}/photos`), productContext))
        .status,
    ).toBe(200);
    expect(
      (
        await deletePhoto(
          request(`/${productId}/photos/photo-id`, "DELETE"),
          photoContext,
        )
      ).status,
    ).toBe(204);
    expect(sent().map(({ url }) => url)).toEqual([
      "http://localhost:5223/api/v1/admin/products/product-id/photos",
      "http://localhost:5223/api/v1/admin/products/product-id/photos/photo-id",
    ]);
    const forwardedDelete = sent()[1].init;
    expect(forwardedDelete.body).toBeUndefined();
    expect(new Headers(forwardedDelete.headers).has("content-type")).toBe(false);
    expect(new Request(sent()[1].url, forwardedDelete).headers.has("content-type")).toBe(false);
    expect(new Headers(forwardedDelete.headers).get("cookie")).toBe(
      "muebleria_access=access",
    );
    expect(sent()).toHaveLength(2);
  });

  it.each([404, 409])("preserves photo delete %i from the backend", async (status) => {
    vi.mocked(fetch).mockResolvedValueOnce(reply(status, { error: "not available" }));
    const response = await deletePhoto(
      request(`/${productId}/photos/photo-id`, "DELETE"),
      photoContext,
    );
    expect(response.status).toBe(status);
    expect(sent()).toHaveLength(1);
    expect(sent()[0].url).toBe(
      "http://localhost:5223/api/v1/admin/products/product-id/photos/photo-id",
    );
  });
});
