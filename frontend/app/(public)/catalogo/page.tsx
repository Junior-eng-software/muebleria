import { CatalogPage } from "../../../components/catalog/catalog-page";
import { loadInitialCatalog } from "../../../lib/server/catalog";

// Also bound a recoverable fallback rendered before any fetch (missing config).
export const revalidate = 300;

export default async function CatalogoRoute() {
  return <CatalogPage {...await loadInitialCatalog()} />;
}
