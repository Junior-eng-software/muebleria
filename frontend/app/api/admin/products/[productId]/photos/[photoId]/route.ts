import { proxyProductRequest } from "../../../proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type RouteContext = { params: { productId: string; photoId: string } };

export async function DELETE(request: Request, context: RouteContext) {
  return proxyProductRequest(request, [
    context.params.productId,
    "photos",
    context.params.photoId,
  ]);
}
