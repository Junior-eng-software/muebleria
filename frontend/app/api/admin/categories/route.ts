import { proxyCategoryRequest } from "./proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  return proxyCategoryRequest(request);
}

export async function POST(request: Request) {
  return proxyCategoryRequest(request);
}
