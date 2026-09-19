import { proxyBackendRequest } from "../proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(request: Request) {
  return proxyBackendRequest(request, "/api/v1/auth/refresh");
}
