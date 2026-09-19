import { proxyBackendRequest } from "../auth/proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  return proxyBackendRequest(request, "/health");
}
