import type { CatalogProduct } from "../../lib/catalog-types";
import Link from "next/link";

interface ProductCardProps {
  product: CatalogProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const displayAttributes = Object.entries(product.attributes).slice(0, 3);

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-md">
      {/* Image placeholder */}
      <div className="flex aspect-[4/3] items-center justify-center bg-gray-100">
        <svg
          className="h-12 w-12 text-gray-300"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z"
          />
        </svg>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base font-semibold text-gray-900 group-hover:text-gray-700">
          {product.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-gray-600">
          {product.description}
        </p>

        {/* Attributes */}
        {displayAttributes.length > 0 && (
          <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
            {displayAttributes.map(([key, val]) => (
              <div key={key} className="flex gap-1">
                <dt className="font-medium capitalize text-gray-600">
                  {key.replace(/_/g, " ")}:
                </dt>
                <dd>
                  {typeof val === "boolean" ? (val ? "Sí" : "No") : String(val)}
                </dd>
              </div>
            ))}
          </dl>
        )}

        {/* CTA */}
        <div className="mt-auto pt-4">
          <Link
            href={`/catalogo/${encodeURIComponent(product.slug)}`}
            className="inline-block text-sm font-medium text-gray-500"
          >
            Ver producto
          </Link>
        </div>
      </div>
    </article>
  );
}
