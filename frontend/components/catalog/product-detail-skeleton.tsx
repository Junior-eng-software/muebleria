export function ProductDetailSkeleton() {
  return (
    <div
      className="animate-pulse"
      aria-busy="true"
      aria-label="Cargando producto"
    >
      {/* Breadcrumb skeleton */}
      <div className="mb-6 flex gap-2">
        <div className="h-4 w-16 rounded bg-gray-200" />
        <div className="h-4 w-4 rounded bg-gray-200" />
        <div className="h-4 w-32 rounded bg-gray-200" />
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Gallery skeleton */}
        <div className="space-y-3">
          <div className="aspect-[4/3] rounded-lg bg-gray-200" />
          <div className="flex gap-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 w-16 rounded-md bg-gray-200 sm:h-20 sm:w-20" />
            ))}
          </div>
        </div>

        {/* Info skeleton */}
        <div className="space-y-6">
          {/* Title */}
          <div className="h-8 w-3/4 rounded bg-gray-200" />
          {/* Description */}
          <div className="space-y-2">
            <div className="h-4 w-full rounded bg-gray-200" />
            <div className="h-4 w-full rounded bg-gray-200" />
            <div className="h-4 w-2/3 rounded bg-gray-200" />
          </div>
          {/* Attributes */}
          <div className="space-y-3">
            <div className="h-4 w-24 rounded bg-gray-200" />
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex justify-between">
                <div className="h-4 w-20 rounded bg-gray-200" />
                <div className="h-4 w-16 rounded bg-gray-200" />
              </div>
            ))}
          </div>
          {/* CTA */}
          <div className="h-12 w-48 rounded-full bg-gray-200" />
        </div>
      </div>
    </div>
  );
}
