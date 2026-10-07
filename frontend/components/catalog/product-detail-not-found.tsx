import Link from "next/link";

export function ProductDetailNotFound() {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed bg-gray-50/50 p-12 text-center">
      <svg
        className="mb-4 h-12 w-12 text-gray-300"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="1"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
        />
      </svg>
      <h2 className="text-lg font-medium text-gray-900">
        Producto no encontrado.
      </h2>
      <p className="mt-1 max-w-sm text-sm text-gray-500">
        El producto que buscas no existe o ha sido retirado del catálogo.
      </p>
      <Link
        href="/catalogo"
        className="mt-4 inline-block rounded-full bg-gray-900 px-5 py-2 text-sm font-medium text-white hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2"
      >
        Volver al catálogo
      </Link>
    </div>
  );
}
