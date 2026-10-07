import { notFound } from "next/navigation";
import { ProductDetailPage } from "../../../../components/catalog/product-detail-page";
import { loadCatalogProductDetail } from "../../../../lib/server/catalog";

export const revalidate = 300;
export const dynamicParams = true;

// Generate and cache requested slugs on demand; never enumerate the catalog.
export function generateStaticParams(): { slug: string }[] {
  return [];
}

export default async function ProductDetailRoute({
  params,
}: {
  params: { slug: string };
}) {
  const result = await loadCatalogProductDetail(params.slug);
  if (result.status === "not-found") notFound();
  // Failed renders must not become a cached fallback for 300 seconds.
  if (result.status === "error")
    throw new Error("No pudimos cargar este producto.");

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ProductDetailPage key={result.product.id} product={result.product} />
    </main>
  );
}
