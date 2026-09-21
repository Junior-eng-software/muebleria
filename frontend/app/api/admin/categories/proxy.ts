import { proxyBackendRequest } from "../../../../lib/server/backend-proxy";

const categoryBackendBasePath = "/api/v1/admin/categories";

/**
 * Proxies only routes inside the fixed category administration backend path.
 * Dynamic segments are encoded as path segments, never interpreted as URLs.
 */
export function proxyCategoryRequest(
  request: Request,
  pathSegments: readonly string[] = [],
) {
  const encodedSegments = pathSegments.map((segment) =>
    encodeURIComponent(segment),
  );
  const backendPath = [categoryBackendBasePath, ...encodedSegments].join("/");

  return proxyBackendRequest(request, backendPath);
}
