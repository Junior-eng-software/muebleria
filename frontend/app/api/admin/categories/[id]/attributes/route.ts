import { proxyCategoryRequest } from "../../proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type RouteContext = { params: { id: string } };

export async function POST(request: Request, context: RouteContext) {
  return proxyCategoryRequest(request, [context.params.id, "attributes"]);
}
