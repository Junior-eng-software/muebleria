import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "../../../../components/ui/toast";
import { ApiError } from "../../../../lib/api";
import ProductsPage from "./page";

const listProducts = vi.fn();
const deleteProduct = vi.fn();
const listCategories = vi.fn();
vi.mock("../../../../lib/admin/products", () => ({
  listProducts: (...args: unknown[]) => listProducts(...args),
  deleteProduct: (...args: unknown[]) => deleteProduct(...args),
}));
vi.mock("../../../../lib/admin/categories", () => ({
  listCategories: (...args: unknown[]) => listCategories(...args),
}));

const categoryA = {
  id: "category-a",
  name: "Sillas",
  slug: "sillas",
  attributes: [],
};
const categoryB = {
  id: "category-b",
  name: "Mesas",
  slug: "mesas",
  attributes: [],
};
const productA = {
  id: "product-a",
  categoryId: categoryA.id,
  name: "Silla Roble",
  slug: "silla-roble",
  description: "",
  attributes: {},
};
const productB = {
  id: "product-b",
  categoryId: categoryB.id,
  name: "Mesa Roble",
  slug: "mesa-roble",
  description: "",
  attributes: {},
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function renderPage() {
  return render(
    <ToastProvider>
      <ProductsPage />
    </ToastProvider>,
  );
}

async function categorySelector() {
  return screen.findByRole("combobox", { name: "Categoría" });
}

describe("ProductsPage category-first listing", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    listCategories.mockResolvedValue([categoryA, categoryB]);
    listProducts.mockResolvedValue([]);
    deleteProduct.mockResolvedValue(undefined);
  });

  it("loads active Categories but no Products, count, or automatic selection", async () => {
    renderPage();
    expect(listCategories).toHaveBeenCalledOnce();
    expect(listProducts).not.toHaveBeenCalled();
    const selector = await categorySelector();
    expect(selector).toHaveValue("");
    expect(
      within(selector).getByRole("option", {
        name: "Selecciona una categoría",
      }),
    ).toHaveValue("");
    expect(
      within(selector).getByRole("option", { name: "Sillas" }),
    ).toHaveValue(categoryA.id);
    expect(within(selector).getByRole("option", { name: "Mesas" })).toHaveValue(
      categoryB.id,
    );
    expect(
      screen.getByText("Selecciona una categoría para ver productos"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/No hay productos activos/),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/total/i)).not.toBeInTheDocument();
    expect(listProducts).not.toHaveBeenCalled();
  });

  it("keeps Nuevo producto available before choosing a Category", () => {
    renderPage();
    expect(
      screen.getByRole("link", { name: "Nuevo producto" }),
    ).toHaveAttribute("href", "/admin/products/new");
  });

  it("lists only after explicit selection, with loading and id-based edit", async () => {
    const pending = deferred<(typeof productA)[]>();
    listProducts.mockReturnValueOnce(pending.promise);
    const user = userEvent.setup();
    renderPage();

    await user.selectOptions(await categorySelector(), categoryA.id);
    expect(listProducts).toHaveBeenCalledExactlyOnceWith(categoryA.id);
    expect(
      screen.getByRole("status", { name: "Cargando productos" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Selecciona una categoría para ver productos"),
    ).not.toBeInTheDocument();

    await act(async () => pending.resolve([productA]));
    const table = screen.getByRole("table");
    expect(within(table).getByText(productA.name)).toBeInTheDocument();
    expect(within(table).getByText(categoryA.name)).toBeInTheDocument();
    expect(within(table).getByRole("link", { name: "Editar" })).toHaveAttribute(
      "href",
      `/admin/products/${productA.id}`,
    );
  });

  it("replaces Category A with B without mixing Products", async () => {
    listProducts
      .mockResolvedValueOnce([productA])
      .mockResolvedValueOnce([productB]);
    const user = userEvent.setup();
    renderPage();
    const selector = await categorySelector();
    await user.selectOptions(selector, categoryA.id);
    expect(
      within(await screen.findByRole("table")).getByText(productA.name),
    ).toBeInTheDocument();
    await user.selectOptions(selector, categoryB.id);
    const table = await screen.findByRole("table");
    expect(within(table).getByText(productB.name)).toBeInTheDocument();
    expect(within(table).queryByText(productA.name)).not.toBeInTheDocument();
    expect(listProducts.mock.calls).toEqual([[categoryA.id], [categoryB.id]]);
  });

  it("ignores a late response from Category A after B has completed", async () => {
    const pendingA = deferred<(typeof productA)[]>();
    const pendingB = deferred<(typeof productB)[]>();
    listProducts
      .mockReturnValueOnce(pendingA.promise)
      .mockReturnValueOnce(pendingB.promise);
    const user = userEvent.setup();
    renderPage();
    const selector = await categorySelector();
    await user.selectOptions(selector, categoryA.id);
    await user.selectOptions(selector, categoryB.id);
    await act(async () => pendingB.resolve([productB]));
    expect(
      within(screen.getByRole("table")).getByText(productB.name),
    ).toBeInTheDocument();
    await act(async () => pendingA.resolve([productA]));
    expect(selector).toHaveValue(categoryB.id);
    expect(
      within(screen.getByRole("table")).getByText(productB.name),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("table")).queryByText(productA.name),
    ).not.toBeInTheDocument();
  });

  it("shows a selected Category empty state distinct from the initial one", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.selectOptions(await categorySelector(), categoryA.id);
    expect(
      await screen.findByText("No hay productos activos en esta categoría"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Selecciona una categoría para ver productos"),
    ).not.toBeInTheDocument();
    expect(listProducts).toHaveBeenCalledExactlyOnceWith(categoryA.id);
  });

  it("does not list Products when there are no active Categories", async () => {
    listCategories.mockResolvedValueOnce([]);
    renderPage();
    expect(
      await screen.findByText("No hay categorías activas disponibles"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Categoría" }),
    ).not.toBeInTheDocument();
    expect(listProducts).not.toHaveBeenCalled();
  });

  it("reports an error loading Categories without requesting Products", async () => {
    listCategories.mockRejectedValueOnce(new ApiError(503));
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El servicio no está disponible",
    );
    expect(listProducts).not.toHaveBeenCalled();
  });

  it("clears selection and Products when the selected Category returns 404", async () => {
    listProducts
      .mockResolvedValueOnce([productA])
      .mockRejectedValueOnce(new ApiError(404));
    const user = userEvent.setup();
    renderPage();
    const selector = await categorySelector();
    await user.selectOptions(selector, categoryA.id);
    expect(
      within(await screen.findByRole("table")).getByText(productA.name),
    ).toBeInTheDocument();
    await user.selectOptions(selector, categoryB.id);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La categoría ya no está disponible",
    );
    expect(selector).toHaveValue("");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(listProducts.mock.calls).toEqual([[categoryA.id], [categoryB.id]]);
  });

  it.each([400, 500])(
    "does not display stale Products after a %i list failure",
    async (status) => {
      listProducts
        .mockResolvedValueOnce([productA])
        .mockRejectedValueOnce(new ApiError(status));
      const user = userEvent.setup();
      renderPage();
      const selector = await categorySelector();
      await user.selectOptions(selector, categoryA.id);
      expect(
        within(await screen.findByRole("table")).getByText(productA.name),
      ).toBeInTheDocument();
      await user.selectOptions(selector, categoryB.id);
      expect(await screen.findByRole("alert")).toHaveTextContent(
        status === 400
          ? "Revisa los datos ingresados"
          : "El servicio no está disponible",
      );
      expect(selector).toHaveValue(categoryB.id);
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expect(listProducts.mock.calls).toEqual([[categoryA.id], [categoryB.id]]);
    },
  );

  it("removes a deleted Product only from the current filtered view", async () => {
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
      },
    });
    Object.defineProperty(HTMLDialogElement.prototype, "close", {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = false;
      },
    });
    listProducts.mockResolvedValueOnce([productA]);
    const user = userEvent.setup();
    renderPage();
    const selector = await categorySelector();
    await user.selectOptions(selector, categoryA.id);
    await screen.findByRole("table");
    await user.click(
      within(screen.getByRole("table")).getByRole("button", {
        name: "Eliminar",
      }),
    );
    expect(
      screen.getByRole("dialog", { name: "Eliminar producto" }),
    ).toBeInTheDocument();
    expect(deleteProduct).not.toHaveBeenCalled();
    await user.click(
      screen.getByRole("button", { name: "Sí, eliminar producto" }),
    );
    await waitFor(() =>
      expect(deleteProduct).toHaveBeenCalledExactlyOnceWith(productA.id),
    );
    expect(
      await screen.findByText("No hay productos activos en esta categoría"),
    ).toBeInTheDocument();
    expect(selector).toHaveValue(categoryA.id);
    expect(listProducts).toHaveBeenCalledExactlyOnceWith(categoryA.id);
  });

  it("never requests Products when the placeholder is reselected", async () => {
    const user = userEvent.setup();
    renderPage();
    const selector = await categorySelector();
    await user.selectOptions(selector, categoryA.id);
    await screen.findByText("No hay productos activos en esta categoría");
    await user.selectOptions(selector, "");
    expect(
      screen.getByText("Selecciona una categoría para ver productos"),
    ).toBeInTheDocument();
    expect(listProducts).toHaveBeenCalledExactlyOnceWith(categoryA.id);
    expect(
      listProducts.mock.calls.every(([categoryId]) => Boolean(categoryId)),
    ).toBe(true);
  });

  it("ignores a stale 404 from A after selecting B", async () => {
    const pendingA = deferred<(typeof productA)[]>();
    listProducts
      .mockReturnValueOnce(pendingA.promise)
      .mockResolvedValueOnce([productB]);
    const user = userEvent.setup();
    renderPage();
    const selector = await categorySelector();
    await user.selectOptions(selector, categoryA.id);
    await user.selectOptions(selector, categoryB.id);
    expect(
      within(await screen.findByRole("table")).getByText(productB.name),
    ).toBeInTheDocument();
    await act(async () => pendingA.reject(new ApiError(404)));
    expect(selector).toHaveValue(categoryB.id);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("table")).getByText(productB.name),
    ).toBeInTheDocument();
  });
});
