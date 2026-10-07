"use client";

import { useRouter } from "next/navigation";
import { ProductDetailError } from "../../../../components/catalog/product-detail-error";

export default function ErrorBoundary({ reset }: { reset: () => void }) {
  const router = useRouter();
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ProductDetailError
        onRetry={() => {
          router.refresh();
          reset();
        }}
      />
    </main>
  );
}
