import { proxyCategoryRequest } from "../proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type RouteContext = { params: { id: string } };

export async function GET(request: Request, context: RouteContext) {
  return proxyCategoryRequest(request, [context.params.id]);
}

export async function PUT(request: Request, context: RouteContext) {
  return proxyCategoryRequest(request, [context.params.id]);
}

export async function DELETE(request: Request, context: RouteContext) {
  return proxyCategoryRequest(request, [context.params.id]);
}
