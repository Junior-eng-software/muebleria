import { proxyCategoryRequest } from "../../../proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type RouteContext = { params: { id: string; key: string } };

export async function PUT(request: Request, context: RouteContext) {
  return proxyCategoryRequest(request, [
    context.params.id,
    "attributes",
    context.params.key,
  ]);
}

export async function DELETE(request: Request, context: RouteContext) {
  return proxyCategoryRequest(request, [
    context.params.id,
    "attributes",
    context.params.key,
  ]);
}
