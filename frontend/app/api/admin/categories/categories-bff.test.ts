import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
} from "../../../../lib/csrf-constants";
import { createCsrfToken } from "../../../../lib/server/csrf";
import { middleware } from "../../../../middleware";
import {
  DELETE as deleteAttribute,
  PUT as updateAttribute,
} from "./[id]/attributes/[key]/route";
import { POST as addAttribute } from "./[id]/attributes/route";
import {
  DELETE as deleteCategory,
  GET as getCategory,
  PUT as updateCategory,
} from "./[id]/route";
import { GET as listCategories, POST as createCategory } from "./route";

function backendResponse(status: number, body: unknown = {}): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers:
      status === 204 ? undefined : { "content-type": "application/json" },
  });
}

function backendRequest(): RequestInit {
  return vi.mocked(fetch).mock.calls[0][1] as RequestInit;
}

function backendUrl(): string {
  return String(vi.mocked(fetch).mock.calls[0][0]);
}

describe("category administration BFF", () => {
  beforeEach(() => {
    vi.stubEnv("BACKEND_API_URL", "http://localhost:5223");
    vi.stubEnv("CSRF_SECRET", "test-csrf-secret-with-at-least-32-bytes-long");
    vi.stubGlobal("fetch", vi.fn());
  });

  it("proxies an authenticated list without forwarding CSRF or unrelated cookies", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(backendResponse(200, []));
    const response = await listCategories(
      new Request("http://localhost:3000/api/admin/categories", {
        headers: {
          cookie:
            "muebleria_access=access; muebleria_refresh=refresh; muebleria_csrf=csrf; unrelated=value",
        },
      }),
    );

    expect(backendUrl()).toBe("http://localhost:5223/api/v1/admin/categories");
    expect(new Headers(backendRequest().headers).get("cookie")).toBe(
      "muebleria_access=access; muebleria_refresh=refresh",
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    await expect(response.json()).resolves.toEqual([]);
  });

  it("maps the category id as an encoded controlled backend path and preserves 404", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(backendResponse(404, { error: {} }));
    const response = await getCategory(
      new Request("http://localhost:3000/api/admin/categories/category-id"),
      { params: { id: "category id" } },
    );

    expect(backendUrl()).toBe(
      "http://localhost:5223/api/v1/admin/categories/category%20id",
    );
    expect(response.status).toBe(404);
  });

  it("preserves anonymous backend 401", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(backendResponse(401));

    const response = await listCategories(
      new Request("http://localhost:3000/api/admin/categories"),
    );

    expect(response.status).toBe(401);
  });

  it("allows a valid CSRF write through middleware and then proxies only auth cookies", async () => {
    const token = await createCsrfToken("refresh-session");
    const headers = {
      cookie: `muebleria_access=access; muebleria_refresh=refresh-session; ${CSRF_COOKIE_NAME}=${token}`,
      [CSRF_HEADER_NAME]: token,
      "content-type": "application/json",
    };
    const middlewareResponse = await middleware(
      new NextRequest("http://localhost:3000/api/admin/categories", {
        method: "POST",
        headers,
      }),
    );
    vi.mocked(fetch).mockResolvedValueOnce(backendResponse(201, {}));

    const response = await createCategory(
      new Request("http://localhost:3000/api/admin/categories", {
        method: "POST",
        headers,
        body: JSON.stringify({ name: "Sofás" }),
      }),
    );

    expect(middlewareResponse.headers.get("x-middleware-next")).toBe("1");
    expect(response.status).toBe(201);
    expect(new Headers(backendRequest().headers).get("cookie")).toBe(
      "muebleria_access=access; muebleria_refresh=refresh-session",
    );
  });

  it("forwards category writes with their method and JSON body while preserving 400 and 409", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        backendResponse(400, { errors: { name: ["Required"] } }),
      )
      .mockResolvedValueOnce(backendResponse(409, { error: "duplicate" }));

    const createRequest = new Request(
      "http://localhost:3000/api/admin/categories",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Sofás", slug: "sofas" }),
      },
    );
    const createResponse = await createCategory(createRequest);
    const createBackendRequest = backendRequest();

    const updateRequest = new Request(
      "http://localhost:3000/api/admin/categories/category-id",
      {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Sofás", slug: "sofas" }),
      },
    );
    const updateResponse = await updateCategory(updateRequest, {
      params: { id: "category-id" },
    });

    expect(createResponse.status).toBe(400);
    expect(createBackendRequest.method).toBe("POST");
    expect(createBackendRequest.body).toBe(
      JSON.stringify({ name: "Sofás", slug: "sofas" }),
    );
    expect(updateResponse.status).toBe(409);
    expect(String(vi.mocked(fetch).mock.calls[1][0])).toBe(
      "http://localhost:5223/api/v1/admin/categories/category-id",
    );
  });

  it("maps delete and all attribute operations to their fixed backend routes", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(backendResponse(204))
      .mockResolvedValueOnce(backendResponse(201, {}))
      .mockResolvedValueOnce(backendResponse(200, {}))
      .mockResolvedValueOnce(backendResponse(204));
    const context = { params: { id: "category-id", key: "material key" } };

    await deleteCategory(
      new Request("http://localhost:3000/api/admin/categories/category-id", {
        method: "DELETE",
      }),
      { params: { id: context.params.id } },
    );
    await addAttribute(
      new Request(
        "http://localhost:3000/api/admin/categories/category-id/attributes",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            key: "material",
            name: "Material",
            dataType: "Text",
            isFilterable: true,
          }),
        },
      ),
      { params: { id: context.params.id } },
    );
    await updateAttribute(
      new Request(
        "http://localhost:3000/api/admin/categories/category-id/attributes/material",
        {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            name: "Material principal",
            dataType: "Text",
            isFilterable: true,
          }),
        },
      ),
      context,
    );
    await deleteAttribute(
      new Request(
        "http://localhost:3000/api/admin/categories/category-id/attributes/material",
        { method: "DELETE" },
      ),
      context,
    );

    const calls = vi.mocked(fetch).mock.calls.map(([url, init]) => ({
      url: String(url),
      method: (init as RequestInit).method,
    }));
    expect(calls).toEqual([
      {
        url: "http://localhost:5223/api/v1/admin/categories/category-id",
        method: "DELETE",
      },
      {
        url: "http://localhost:5223/api/v1/admin/categories/category-id/attributes",
        method: "POST",
      },
      {
        url: "http://localhost:5223/api/v1/admin/categories/category-id/attributes/material%20key",
        method: "PUT",
      },
      {
        url: "http://localhost:5223/api/v1/admin/categories/category-id/attributes/material%20key",
        method: "DELETE",
      },
    ]);
  });
});
