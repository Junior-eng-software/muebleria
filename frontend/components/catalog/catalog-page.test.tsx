import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  catalogCategories,
  catalogProducts,
} from "../../tests/catalog-fixtures";
import {
  CatalogApiError,
  getCatalogCategories,
  getCatalogProducts,
} from "../../lib/catalog-api";
import type { CatalogPageResponse } from "../../lib/catalog-types";
import type { InitialCatalogData } from "../../lib/server/catalog";
import { CatalogPage } from "./catalog-page";
import { CatalogSkeleton } from "./catalog-skeleton";

vi.mock("../../lib/catalog-api", async (original) => ({
  ...(await original<typeof import("../../lib/catalog-api")>()),
  getCatalogProducts: vi.fn(),
  getCatalogCategories: vi.fn(),
}));

const productsMock = vi.mocked(getCatalogProducts);
const categoriesMock = vi.mocked(getCatalogCategories);
const initial: InitialCatalogData = {
  initialCategories: catalogCategories,
  initialCategory: catalogCategories[0],
  initialProducts: catalogProducts,
  initialNextCursor: null,
};
function mount(overrides: Partial<InitialCatalogData> = {}) {
  return render(<CatalogPage {...initial} {...overrides} />);
}
async function settle() {
  await act(async () => {
    await Promise.resolve();
  });
}
async function debounce() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(350);
  });
}
function edit(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
function booleanOption(label: string) {
  return within(screen.getByRole("group", { name: "Extensible" })).getByRole(
    "button",
    { name: label },
  );
}
function deferred() {
  let resolve!: (page: CatalogPageResponse) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<CatalogPageResponse>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

describe("CatalogPage real first-page integration", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    productsMock.mockReset();
    categoriesMock.mockReset();
    productsMock.mockResolvedValue({
      items: catalogProducts,
      nextCursor: null,
    });
    categoriesMock.mockResolvedValue(catalogCategories);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("renders server data immediately without duplicating requests", () => {
    mount();
    expect(
      screen.getByRole("heading", { name: "Catálogo" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: catalogProducts[0].name }),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Cargando catálogo"),
    ).not.toBeInTheDocument();
    expect(productsMock).not.toHaveBeenCalled();
    expect(categoriesMock).not.toHaveBeenCalled();
  });
  it("selects the first real Category using accessible pills", () => {
    mount();
    expect(screen.getByRole("button", { name: "Mesas" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Sillas" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });
  it("renders real schema filters and Text always as input", () => {
    mount();
    expect(screen.getByLabelText("Material")).toHaveAttribute("type", "text");
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Ancho (cm)")).toHaveAttribute(
      "inputmode",
      "decimal",
    );
    expect(screen.getAllByLabelText("Ancho (cm)")).toHaveLength(1);
  });
  it("keeps Boolean Todos/Sí/No segmented appearance and selection", () => {
    mount();
    expect(booleanOption("Todos")).toHaveAttribute("aria-pressed", "true");
    expect(booleanOption("Sí")).toBeInTheDocument();
    expect(booleanOption("No")).toBeInTheDocument();
  });
  it.each([
    ["Sí", true],
    ["No", false],
  ] as const)("applies Boolean %s immediately", async (label, value) => {
    mount();
    fireEvent.click(booleanOption(label));
    await settle();
    expect(productsMock.mock.calls[0].slice(0, 2)).toEqual([
      "mesas",
      { extensible: value },
    ]);
    expect(booleanOption(label)).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByLabelText("Quitar filtro Extensible"),
    ).toBeInTheDocument();
  });
  it("Todos omits the previously applied Boolean", async () => {
    mount();
    fireEvent.click(booleanOption("Sí"));
    await settle();
    fireEvent.click(booleanOption("Todos"));
    await settle();
    expect(productsMock.mock.lastCall?.[1]).toEqual({ extensible: undefined });
    expect(
      screen.queryByLabelText("Quitar filtro Extensible"),
    ).not.toBeInTheDocument();
  });
  it("debounces Text, preserves case and chips represent sent filters", async () => {
    mount();
    edit("Material", "ROBLE");
    expect(productsMock).not.toHaveBeenCalled();
    expect(
      screen.queryByLabelText("Quitar filtro Material"),
    ).not.toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(349);
    });
    expect(productsMock).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(productsMock.mock.lastCall?.[1]).toEqual({ material: "ROBLE" });
    expect(screen.getByLabelText("Quitar filtro Material")).toBeInTheDocument();
  });
  it("Number preserves a single exact decimal without JS Number conversion", async () => {
    mount();
    edit("Ancho (cm)", "12345678901234567890.01");
    await debounce();
    expect(productsMock.mock.lastCall?.[1]).toEqual({
      ancho: "12345678901234567890.01",
    });
  });
  it("does not silently convert decimal commas", async () => {
    productsMock.mockRejectedValue(new CatalogApiError(400));
    mount();
    edit("Ancho (cm)", "12,5");
    await debounce();
    expect(productsMock.mock.lastCall?.[1]).toEqual({ ancho: "12,5" });
    expect(screen.getByText("Error al cargar productos")).toBeInTheDocument();
    expect(
      screen.queryByText("Sin resultados para estos filtros"),
    ).not.toBeInTheDocument();
  });
  it("empty Number removes the filter", async () => {
    mount();
    edit("Ancho (cm)", "12.5");
    await debounce();
    edit("Ancho (cm)", "");
    await debounce();
    expect(productsMock.mock.lastCall?.[1]).toEqual({ ancho: undefined });
    expect(
      screen.queryByLabelText("Quitar filtro Ancho (cm)"),
    ).not.toBeInTheDocument();
  });
  it("combines two keys in one request", async () => {
    mount();
    edit("Material", "Madera");
    edit("Ancho (cm)", "180");
    await debounce();
    expect(productsMock).toHaveBeenCalledTimes(1);
    expect(productsMock.mock.lastCall?.[1]).toEqual({
      material: "Madera",
      ancho: "180",
    });
  });
  it("changes Category using new slug, clears filters and shows new schema", async () => {
    mount();
    edit("Material", "Madera");
    await debounce();
    fireEvent.click(screen.getByRole("button", { name: "Sillas" }));
    await settle();
    expect(productsMock.mock.lastCall?.slice(0, 2)).toEqual(["sillas", {}]);
    expect(screen.queryByLabelText("Material")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Quitar filtro Material"),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Tapizada" })).toBeInTheDocument();
  });
  it("Category switch cancels pending debounce", async () => {
    mount();
    edit("Material", "Madera");
    fireEvent.click(screen.getByRole("button", { name: "Sillas" }));
    await debounce();
    expect(productsMock).toHaveBeenCalledTimes(1);
    expect(productsMock.mock.lastCall?.[0]).toBe("sillas");
  });
  it("never queries Products when no Category exists", async () => {
    mount({
      initialCategories: [],
      initialCategory: null,
      initialProducts: [],
    });
    await debounce();
    expect(
      screen.getByText("No hay categorías disponibles."),
    ).toBeInTheDocument();
    expect(productsMock).not.toHaveBeenCalled();
  });
  it("removes only the chosen chip and reloads first page", async () => {
    mount();
    edit("Material", "Madera");
    edit("Ancho (cm)", "180");
    await debounce();
    fireEvent.click(screen.getByLabelText("Quitar filtro Material"));
    await settle();
    expect(productsMock.mock.lastCall?.slice(0, 2)).toEqual([
      "mesas",
      { ancho: "180" },
    ]);
    expect(screen.getByLabelText("Material")).toHaveValue("");
    expect(
      screen.getByLabelText("Quitar filtro Ancho (cm)"),
    ).toBeInTheDocument();
  });
  it("clears all filters without changing Category", async () => {
    mount();
    fireEvent.click(booleanOption("Sí"));
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    await settle();
    expect(productsMock.mock.lastCall?.slice(0, 2)).toEqual(["mesas", {}]);
    expect(screen.getByRole("button", { name: "Mesas" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(booleanOption("Todos")).toHaveAttribute("aria-pressed", "true");
  });
  it("localizes loading to Products, preserving pills and filters", () => {
    const pending = deferred();
    productsMock.mockReturnValue(pending.promise);
    mount();
    fireEvent.click(booleanOption("Sí"));
    expect(screen.getByLabelText("Cargando productos")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(screen.getByRole("button", { name: "Mesas" })).toBeInTheDocument();
    expect(screen.getByLabelText("Material")).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Cargando catálogo"),
    ).not.toBeInTheDocument();
  });
  it("distinguishes an empty Category with no filters", () => {
    mount({ initialCategory: catalogCategories[2], initialProducts: [] });
    expect(
      screen.getByText("No hay productos disponibles en esta categoría."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Filtros")).not.toBeInTheDocument();
  });
  it("keeps schema filters available even for an empty Category", () => {
    mount({ initialProducts: [] });
    expect(screen.getByLabelText("Material")).toBeInTheDocument();
  });
  it("no-results offers clearing filters and returns to Category-empty", async () => {
    productsMock.mockResolvedValue({ items: [], nextCursor: null });
    mount();
    fireEvent.click(booleanOption("Sí"));
    await settle();
    expect(
      screen.getByText("Sin resultados para estos filtros"),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getAllByRole("button", { name: "Limpiar filtros" })[1],
    );
    await settle();
    expect(productsMock.mock.lastCall?.[1]).toEqual({});
    expect(
      screen.getByText("No hay productos disponibles en esta categoría."),
    ).toBeInTheDocument();
  });
  it("error Retry repeats the current Category and filters", async () => {
    productsMock
      .mockRejectedValueOnce(new CatalogApiError(400))
      .mockResolvedValueOnce({ items: catalogProducts, nextCursor: null });
    mount();
    edit("Material", "Roble");
    await debounce();
    expect(screen.getByText("Error al cargar productos")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await settle();
    expect(productsMock.mock.calls.map((call) => call.slice(0, 2))).toEqual([
      ["mesas", { material: "Roble" }],
      ["mesas", { material: "Roble" }],
    ]);
    expect(
      screen.getByRole("heading", { name: catalogProducts[0].name }),
    ).toBeInTheDocument();
  });
  it("initial Products error is recoverable", async () => {
    mount({ initialProducts: [], initialError: "products" });
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await settle();
    expect(productsMock.mock.lastCall?.slice(0, 2)).toEqual(["mesas", {}]);
  });
  it("initial Categories error retries Categories then first Products", async () => {
    mount({
      initialCategories: [],
      initialCategory: null,
      initialProducts: [],
      initialError: "categories",
    });
    expect(screen.getByText("Error al cargar categorías")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await settle();
    expect(categoriesMock).toHaveBeenCalledTimes(1);
    expect(productsMock.mock.lastCall?.slice(0, 2)).toEqual(["mesas", {}]);
  });
  it("Categories retry can yield genuinely empty data without Products", async () => {
    categoriesMock.mockResolvedValue([]);
    mount({
      initialCategories: [],
      initialCategory: null,
      initialProducts: [],
      initialError: "categories",
    });
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await settle();
    expect(
      screen.getByText("No hay categorías disponibles."),
    ).toBeInTheDocument();
    expect(productsMock).not.toHaveBeenCalled();
  });
  it("fast typing dispatches only latest values and cancels on unmount", async () => {
    const mounted = mount();
    edit("Material", "R");
    edit("Material", "Ro");
    edit("Material", "Roble");
    await debounce();
    expect(productsMock).toHaveBeenCalledTimes(1);
    expect(productsMock.mock.lastCall?.[1]).toEqual({ material: "Roble" });
    edit("Material", "Metal");
    mounted.unmount();
    await debounce();
    expect(productsMock).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("old response cannot overwrite newer Text even when fetch ignores abort", async () => {
    const old = deferred();
    const recent = deferred();
    productsMock
      .mockReturnValueOnce(old.promise)
      .mockReturnValueOnce(recent.promise);
    mount();
    edit("Material", "Roble");
    await debounce();
    edit("Material", "Metal");
    expect(productsMock.mock.calls[0][2]?.signal?.aborted).toBe(true);
    await debounce();
    await act(async () => {
      recent.resolve({
        items: [{ ...catalogProducts[0], name: "Producto reciente" }],
        nextCursor: null,
      });
    });
    await act(async () => {
      old.resolve({ items: catalogProducts, nextCursor: "old" });
    });
    expect(screen.getByText("Producto reciente")).toBeInTheDocument();
    expect(screen.queryByText(catalogProducts[0].name)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cargar más" }),
    ).not.toBeInTheDocument();
  });
  it("Category switch invalidates an in-flight response", async () => {
    const old = deferred();
    productsMock
      .mockReturnValueOnce(old.promise)
      .mockResolvedValueOnce({ items: [], nextCursor: null });
    mount();
    fireEvent.click(booleanOption("Sí"));
    fireEvent.click(screen.getByRole("button", { name: "Sillas" }));
    await settle();
    await act(async () => {
      old.resolve({ items: catalogProducts, nextCursor: null });
    });
    expect(
      screen.getByText("No hay productos disponibles en esta categoría."),
    ).toBeInTheDocument();
    expect(screen.queryByText(catalogProducts[0].name)).not.toBeInTheDocument();
  });
  it("clear during an in-flight request invalidates the old response", async () => {
    const old = deferred();
    productsMock
      .mockReturnValueOnce(old.promise)
      .mockResolvedValueOnce({ items: [], nextCursor: null });
    mount();
    fireEvent.click(booleanOption("Sí"));
    fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    await settle();
    await act(async () => {
      old.resolve({ items: catalogProducts, nextCursor: "old" });
    });
    expect(
      screen.getByText("No hay productos disponibles en esta categoría."),
    ).toBeInTheDocument();
  });
  it("an aborted old request never displays an error", async () => {
    const old = deferred();
    productsMock
      .mockReturnValueOnce(old.promise)
      .mockResolvedValueOnce({ items: [], nextCursor: null });
    mount();
    fireEvent.click(booleanOption("Sí"));
    fireEvent.click(booleanOption("No"));
    await settle();
    await act(async () => {
      old.reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
    });
    expect(
      screen.queryByText("Error al cargar productos"),
    ).not.toBeInTheDocument();
  });
  it("unmount aborts active requests", () => {
    productsMock.mockReturnValue(deferred().promise);
    const mounted = mount();
    fireEvent.click(booleanOption("Sí"));
    mounted.unmount();
    expect(productsMock.mock.calls[0][2]?.signal?.aborted).toBe(true);
  });
  it("preserves card placeholder/composition and links to real US02 detail", () => {
    mount();
    expect(screen.queryByText("Detalle próximamente")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver producto" })).toHaveAttribute(
      "href",
      `/catalogo/${catalogProducts[0].slug}`,
    );
    expect(screen.getByText("Ver producto")).toBeInTheDocument();
    expect(
      screen.getByRole("article").querySelector("svg"),
    ).toBeInTheDocument();
  });
  it("shows enabled Load more only when real nextCursor exists, never slices initial data", () => {
    mount({
      initialProducts: Array.from({ length: 12 }, (_, id) => ({
        ...catalogProducts[0],
        id: String(id),
      })),
      initialNextCursor: "opaque",
    });
    expect(screen.getAllByRole("article")).toHaveLength(12);
    expect(screen.getByRole("button", { name: "Cargar más" })).toBeEnabled();
    expect(productsMock).not.toHaveBeenCalled();
  });
  it("null cursor marks the real end", () => {
    mount();
    expect(
      screen.getByText("Has visto todos los productos de esta categoría."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cargar más" }),
    ).not.toBeInTheDocument();
  });
  it("preserves the semantic catalog skeleton for server/retry loading", () => {
    render(<CatalogSkeleton />);
    expect(screen.getByLabelText("Cargando catálogo")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });
});
