import { proxyProductRequest } from "../proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type RouteContext = { params: { productId: string } };

export async function GET(request: Request, context: RouteContext) {
  return proxyProductRequest(request, [context.params.productId]);
}

export async function PUT(request: Request, context: RouteContext) {
  return proxyProductRequest(request, [context.params.productId], "product");
}

export async function DELETE(request: Request, context: RouteContext) {
  return proxyProductRequest(request, [context.params.productId]);
}
