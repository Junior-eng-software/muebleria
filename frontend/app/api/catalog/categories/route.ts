import { proxyPublicCatalog } from "../../../../lib/server/catalog";
export const dynamic = "force-dynamic";
export function GET(request: Request): Promise<Response> {
  return proxyPublicCatalog(request, "categories");
}
