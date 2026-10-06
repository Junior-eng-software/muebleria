import { CatalogSkeleton } from "../../../components/catalog/catalog-skeleton";

export default function CatalogLoading() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Catálogo
        </h1>
        <p className="mt-2 text-base text-gray-600">
          Explora nuestra colección de muebles artesanales. Selecciona una
          categoría para descubrir piezas únicas.
        </p>
      </header>
      <CatalogSkeleton />
    </main>
  );
}
