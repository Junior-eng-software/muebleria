import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StrictMode } from "react";

import { getCatalogProducts, CatalogApiError } from "../../lib/catalog-api";
import type {
  CatalogPageResponse,
  CatalogProduct,
} from "../../lib/catalog-types";
import {
  catalogCategories,
  catalogProducts,
} from "../../tests/catalog-fixtures";
import { CatalogPage } from "./catalog-page";

vi.mock("../../lib/catalog-api", async (original) => ({
  ...(await original<typeof import("../../lib/catalog-api")>()),
  getCatalogProducts: vi.fn(),
  getCatalogCategories: vi.fn(),
}));
const request = vi.mocked(getCatalogProducts);
function product(name: string, id = name): CatalogProduct {
  return { ...catalogProducts[0], id, name };
}
function mount(cursor: string | null = "first-cursor", strict = false) {
  const page = (
    <CatalogPage
      initialCategories={catalogCategories}
      initialCategory={catalogCategories[0]}
      initialProducts={catalogProducts}
      initialNextCursor={cursor}
    />
  );
  return render(strict ? <StrictMode>{page}</StrictMode> : page);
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
  let reject!: (error: Error) => void;
  const promise = new Promise<CatalogPageResponse>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function names() {
  return screen
    .getAllByRole("article")
    .map((article) => within(article).getByRole("heading").textContent);
}

describe("catalog real cursor pagination", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    request.mockReset();
    request.mockResolvedValue({ items: [], nextCursor: null });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("null cursor prevents all additional requests", async () => {
    mount(null);
    await debounce();
    expect(
      screen.queryByRole("button", { name: "Cargar más" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Has visto todos los productos de esta categoría."),
    ).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });
  it("initial cursor enables Load more, with no prefetch", () => {
    mount();
    expect(screen.getByRole("button", { name: "Cargar más" })).toBeEnabled();
    expect(request).not.toHaveBeenCalled();
  });
  it("initial server dataset remains usable after StrictMode effect replay", async () => {
    request.mockResolvedValue({ items: [product("Next")], nextCursor: null });
    mount("initial-cursor", true);
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    await settle();
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.lastCall?.[2]?.cursor).toBe("initial-cursor");
    expect(names()).toEqual([catalogProducts[0].name, "Next"]);
  });
  it("sends the exact current cursor, Category and limit 12", async () => {
    mount("opaque_unchanged");
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    await settle();
    expect(request).toHaveBeenCalledWith(
      "mesas",
      {},
      {
        cursor: "opaque_unchanged",
        limit: 12,
        signal: expect.any(AbortSignal),
      },
    );
  });
  it("appends without replacing or reordering Products and uses the next cursor", async () => {
    request
      .mockResolvedValueOnce({
        items: [product("Zeta"), product("Alfa")],
        nextCursor: "second-cursor",
      })
      .mockResolvedValueOnce({ items: [product("Final")], nextCursor: null });
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    await settle();
    expect(names()).toEqual([catalogProducts[0].name, "Zeta", "Alfa"]);
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    await settle();
    expect(request.mock.calls.map((call) => call[2]?.cursor)).toEqual([
      "first-cursor",
      "second-cursor",
    ]);
    expect(names()).toEqual([catalogProducts[0].name, "Zeta", "Alfa", "Final"]);
    expect(screen.getByRole("button", { name: "Cargar más" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    expect(request).toHaveBeenCalledTimes(2);
  });
  it("never silently deduplicates backend items", async () => {
    request.mockResolvedValue({
      items: [{ ...catalogProducts[0], name: "Repeated id from backend" }],
      nextCursor: null,
    });
    const warning = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    try {
      mount();
      fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
      await settle();
      expect(screen.getAllByRole("article")).toHaveLength(2);
      expect(names()).toEqual([
        catalogProducts[0].name,
        "Repeated id from backend",
      ]);
    } finally {
      warning.mockRestore();
    }
  });
  it("preserves the grid and filters while append is loading", async () => {
    const pending = deferred();
    request.mockReturnValue(pending.promise);
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    expect(screen.getByRole("button", { name: "Cargando…" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Cargando…" }).parentElement,
    ).toHaveAttribute("aria-busy", "true");
    expect(names()).toEqual([catalogProducts[0].name]);
    expect(screen.getByLabelText("Material")).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Cargando productos"),
    ).not.toBeInTheDocument();
    await act(async () => {
      pending.resolve({ items: [], nextCursor: null });
    });
  });
  it("blocks two clicks synchronously before a React commit", async () => {
    const pending = deferred();
    request.mockReturnValue(pending.promise);
    mount();
    const button = screen.getByRole("button", { name: "Cargar más" });
    act(() => {
      button.click();
      button.click();
    });
    expect(request).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.resolve({ items: [product("Next")], nextCursor: "next" });
    });
    expect(names()).toEqual([catalogProducts[0].name, "Next"]);
  });
  it("keeps focus on the pagination button across append and the final page", async () => {
    request
      .mockResolvedValueOnce({ items: [product("Next")], nextCursor: "next" })
      .mockResolvedValueOnce({ items: [product("Last")], nextCursor: null });
    mount();
    const button = screen.getByRole("button", { name: "Cargar más" });
    button.focus();
    fireEvent.click(button);
    await settle();
    expect(button).toHaveFocus();
    fireEvent.click(button);
    await settle();
    expect(button).toHaveFocus();
    expect(button).toBeDisabled();
    expect(
      screen.getByText("Has visto todos los productos de esta categoría."),
    ).toBeInTheDocument();
  });
  it.each([400, 404, 500])(
    "HTTP %s shows a localized error and preserves Products",
    async (status) => {
      request.mockRejectedValue(new CatalogApiError(status));
      mount();
      fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
      await settle();
      expect(names()).toEqual([catalogProducts[0].name]);
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No pudimos cargar más productos.",
      );
      expect(screen.getByRole("button", { name: "Reintentar" })).toBeEnabled();
      expect(
        screen.getByRole("button", { name: "Reintentar" }),
      ).toHaveAttribute("aria-describedby", "catalog-pagination-error");
      expect(
        screen.queryByText("Error al cargar productos"),
      ).not.toBeInTheDocument();
    },
  );
  it("Retry retains exact query and cursor, appends once and clears localized error", async () => {
    request
      .mockRejectedValueOnce(new Error("technical detail not shown"))
      .mockResolvedValueOnce({
        items: [product("Recovered")],
        nextCursor: "recovered-cursor",
      });
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    await settle();
    expect(
      screen.queryByText("technical detail not shown"),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await settle();
    expect(
      request.mock.calls.map((call) => [
        call[0],
        call[1],
        call[2]?.limit,
        call[2]?.cursor,
      ]),
    ).toEqual([
      ["mesas", {}, 12, "first-cursor"],
      ["mesas", {}, 12, "first-cursor"],
    ]);
    expect(names()).toEqual([catalogProducts[0].name, "Recovered"]);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
  it("Retry double click cannot start concurrent append", async () => {
    const pending = deferred();
    request
      .mockRejectedValueOnce(new Error("failed"))
      .mockReturnValueOnce(pending.promise);
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    await settle();
    const retry = screen.getByRole("button", { name: "Reintentar" });
    act(() => {
      retry.click();
      retry.click();
    });
    expect(request).toHaveBeenCalledTimes(2);
    expect(
      screen.queryByRole("button", { name: "Reintentar" }),
    ).not.toBeInTheDocument();
    await act(async () => {
      pending.resolve({ items: [product("Recovered")], nextCursor: null });
    });
    expect(names()).toEqual([catalogProducts[0].name, "Recovered"]);
  });
  it("append and Retry preserve Text, exact Number, Boolean and limit", async () => {
    mount();
    edit("Material", "ROBLE");
    edit("Ancho (cm)", "12345678901234567890.01");
    request.mockResolvedValueOnce({
      items: catalogProducts,
      nextCursor: "filtered-cursor",
    });
    fireEvent.click(booleanOption("No"));
    await settle();
    const filters = {
      material: "ROBLE",
      ancho: "12345678901234567890.01",
      extensible: false,
    };
    expect(request.mock.lastCall?.[2]).not.toHaveProperty("cursor");
    request.mockRejectedValueOnce(new Error("failed")).mockResolvedValueOnce({
      items: [product("Filtered next")],
      nextCursor: null,
    });
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await settle();
    for (const call of request.mock.calls.slice(1)) {
      expect(call[0]).toBe("mesas");
      expect(call[1]).toEqual(filters);
      expect(call[2]).toMatchObject({ limit: 12, cursor: "filtered-cursor" });
    }
    expect(screen.getByLabelText("Material")).toHaveValue("ROBLE");
    expect(screen.getByLabelText("Ancho (cm)")).toHaveValue(filters.ancho);
    expect(booleanOption("No")).toHaveAttribute("aria-pressed", "true");
  });

  const changes = [
    "Category",
    "Text",
    "Number",
    "Boolean",
    "remove chip",
    "clear filters",
  ] as const;
  it.each(changes)(
    "%s during append invalidates old items AND old nextCursor",
    async (change) => {
      mount();
      // Establish applied filters so chip/remove/clear have meaningful state.
      request.mockResolvedValueOnce({
        items: catalogProducts,
        nextCursor: "filtered-cursor",
      });
      fireEvent.click(booleanOption("Sí"));
      await settle();
      const stale = deferred();
      request.mockReturnValueOnce(stale.promise);
      fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
      const oldSignal = request.mock.lastCall?.[2]?.signal;
      request.mockResolvedValueOnce({
        items: [product("New base")],
        nextCursor: "new-base-cursor",
      });
      if (change === "Category")
        fireEvent.click(screen.getByRole("button", { name: "Sillas" }));
      else if (change === "Text") edit("Material", "Metal");
      else if (change === "Number") edit("Ancho (cm)", "180");
      else if (change === "Boolean") fireEvent.click(booleanOption("No"));
      else if (change === "remove chip")
        fireEvent.click(screen.getByLabelText("Quitar filtro Extensible"));
      else
        fireEvent.click(
          screen.getByRole("button", { name: "Limpiar filtros" }),
        );
      expect(oldSignal?.aborted).toBe(true);
      await debounce();
      expect(request.mock.lastCall?.[2]).not.toHaveProperty("cursor");
      await act(async () => {
        stale.resolve({
          items: [product("Stale append")],
          nextCursor: "stale-cursor",
        });
      });
      expect(names()).toEqual(["New base"]);
      request.mockResolvedValueOnce({
        items: [product("Valid next")],
        nextCursor: null,
      });
      fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
      await settle();
      expect(request.mock.lastCall?.[2]?.cursor).toBe("new-base-cursor");
      expect(request.mock.lastCall?.[0]).toBe(
        change === "Category" ? "sillas" : "mesas",
      );
      expect(names()).toEqual(["New base", "Valid next"]);
    },
  );
  it("typing invalidates append immediately even before debounce expires", async () => {
    const stale = deferred();
    request.mockReturnValueOnce(stale.promise);
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    edit("Material", "Metal");
    expect(request.mock.calls[0][2]?.signal?.aborted).toBe(true);
    await act(async () => {
      stale.resolve({ items: [product("Stale")], nextCursor: null });
    });
    expect(screen.getByLabelText("Cargando productos")).toBeInTheDocument();
    expect(screen.queryByText("Stale")).not.toBeInTheDocument();
    request.mockResolvedValueOnce({
      items: [product("Fresh")],
      nextCursor: null,
    });
    await debounce();
    expect(names()).toEqual(["Fresh"]);
  });
  it("a stale append finally cannot unlock another append of the new dataset", async () => {
    const stale = deferred();
    request.mockReturnValueOnce(stale.promise);
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    request.mockResolvedValueOnce({
      items: [product("New base")],
      nextCursor: "new-cursor",
    });
    fireEvent.click(screen.getByRole("button", { name: "Sillas" }));
    await settle();
    const active = deferred();
    request.mockReturnValueOnce(active.promise);
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    await act(async () => {
      stale.resolve({ items: [product("Stale")], nextCursor: null });
    });
    expect(screen.getByRole("button", { name: "Cargando…" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Cargando…" }));
    expect(request).toHaveBeenCalledTimes(3);
    await act(async () => {
      active.resolve({ items: [product("Valid")], nextCursor: null });
    });
    expect(names()).toEqual(["New base", "Valid"]);
  });
  it.each(changes)(
    "%s clears the append error and resets to a fresh first page",
    async (change) => {
      mount();
      request.mockResolvedValueOnce({
        items: catalogProducts,
        nextCursor: "filtered",
      });
      fireEvent.click(booleanOption("Sí"));
      await settle();
      request.mockRejectedValueOnce(new Error("failed"));
      fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
      await settle();
      expect(screen.getByRole("alert")).toBeInTheDocument();
      request.mockResolvedValueOnce({
        items: [product("Fresh")],
        nextCursor: null,
      });
      if (change === "Category")
        fireEvent.click(screen.getByRole("button", { name: "Sillas" }));
      else if (change === "Text") edit("Material", "Metal");
      else if (change === "Number") edit("Ancho (cm)", "180");
      else if (change === "Boolean") fireEvent.click(booleanOption("No"));
      else if (change === "remove chip")
        fireEvent.click(screen.getByLabelText("Quitar filtro Extensible"));
      else
        fireEvent.click(
          screen.getByRole("button", { name: "Limpiar filtros" }),
        );
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      await debounce();
      expect(names()).toEqual(["Fresh"]);
      expect(
        screen.queryByRole("button", { name: "Cargar más" }),
      ).not.toBeInTheDocument();
      expect(request.mock.lastCall?.[2]).not.toHaveProperty("cursor");
    },
  );
  it("base Retry resets the cursor and replaces the dataset, never appends", async () => {
    mount();
    request.mockRejectedValueOnce(new Error("base failure"));
    fireEvent.click(booleanOption("Sí"));
    await settle();
    request.mockResolvedValueOnce({
      items: [product("Recovered base")],
      nextCursor: "recovered-base-cursor",
    });
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await settle();
    expect(names()).toEqual(["Recovered base"]);
    expect(request.mock.lastCall?.[2]).not.toHaveProperty("cursor");
    request.mockResolvedValueOnce({
      items: [product("Next")],
      nextCursor: null,
    });
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    await settle();
    expect(request.mock.lastCall?.[2]?.cursor).toBe("recovered-base-cursor");
    expect(names()).toEqual(["Recovered base", "Next"]);
  });
  it("an active AbortError never displays an append error", async () => {
    request.mockRejectedValue(
      Object.assign(new Error("aborted"), { name: "AbortError" }),
    );
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    await settle();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cargar más" })).toBeEnabled();
    expect(names()).toEqual([catalogProducts[0].name]);
  });
  it("obsolete AbortError cannot display an error after changing Category", async () => {
    const stale = deferred();
    request.mockReturnValueOnce(stale.promise);
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    request.mockResolvedValueOnce({
      items: [product("Fresh")],
      nextCursor: null,
    });
    fireEvent.click(screen.getByRole("button", { name: "Sillas" }));
    await settle();
    await act(async () => {
      stale.reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(names()).toEqual(["Fresh"]);
  });
  it("unmount aborts append and late completion is ignored", async () => {
    const pending = deferred();
    request.mockReturnValue(pending.promise);
    const mounted = mount();
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    const signal = request.mock.lastCall?.[2]?.signal;
    mounted.unmount();
    expect(signal?.aborted).toBe(true);
    await act(async () => {
      pending.resolve({ items: [product("Late")], nextCursor: "late" });
    });
    expect(request).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("empty final append preserves products and prevents further requests", async () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    await settle();
    expect(names()).toEqual([catalogProducts[0].name]);
    expect(screen.getByRole("button", { name: "Cargar más" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
    expect(request).toHaveBeenCalledTimes(1);
  });
});
