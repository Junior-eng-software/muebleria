import { clearCsrfCookie } from "../../../../lib/server/csrf";
import { proxyBackendRequest } from "../proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(request: Request) {
  const response = await proxyBackendRequest(request, "/api/v1/auth/logout");

  if (response.ok) {
    clearCsrfCookie(response);
  }

  return response;
}
