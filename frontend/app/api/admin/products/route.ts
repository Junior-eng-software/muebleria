import { proxyProductRequest } from "./proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  return proxyProductRequest(request);
}

export async function POST(request: Request) {
  return proxyProductRequest(request, [], "product");
}
