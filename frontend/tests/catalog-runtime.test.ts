import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

it("public catalog and detail runtime have no mock/admin/auth/CSRF dependencies", () => {
  const directory = resolve(process.cwd(), "components/catalog");
  const files = readdirSync(directory).filter(
    (file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx"),
  );
  const source =
    files
      .map((file) => readFileSync(resolve(directory, file), "utf8"))
      .join("\n") +
    readFileSync(resolve(process.cwd(), "lib/catalog-api.ts"), "utf8") +
    readFileSync(resolve(process.cwd(), "lib/server/catalog.ts"), "utf8") +
    ["page.tsx", "loading.tsx", "error.tsx", "not-found.tsx"]
      .map((file) =>
        readFileSync(
          resolve(process.cwd(), "app/(public)/catalogo/[slug]", file),
          "utf8",
        ),
      )
      .join("\n");
  expect(source).not.toMatch(
    /catalog-mock-data|product-detail-mock-data|product-detail-fixtures|mockCategories|mockProducts|__loading__|__error__|\/mock\/|apiJson|csrfProtectedFetch|proxyBackendRequest|credentials:\s*"include"|\/api\/auth\//,
  );
  expect(source).not.toMatch(
    /wa\.me|whatsappUrl|visibleCount|filterProducts|toLowerCase\(|generateMetadata|application\/ld\+json|dangerouslySetInnerHTML/,
  );
  expect(source).not.toMatch(
    /revalidatePath|revalidateTag|webhook|REVALIDATION_SECRET/,
  );
  expect(source).not.toMatch(
    /atob\(|btoa\(|JSON\.parse\(|\.sort\(|useSearchParams|IntersectionObserver|history\.(pushState|replaceState)|localStorage|sessionStorage/,
  );
});
