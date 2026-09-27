import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProductsPage from "./page";
import { ToastProvider } from "../../../../components/ui/toast";

vi.mock("../../../../components/ui/modal", () => ({
  Modal: ({
    isOpen,
    title,
    description,
    children,
  }: {
    isOpen: boolean;
    title: string;
    description?: string;
    children: React.ReactNode;
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
        {children}
      </div>
    ) : null,
}));

const listProducts = vi.fn();
const listCategories = vi.fn();
const deleteProduct = vi.fn();
vi.mock("../../../../lib/admin/products", () => ({
  listProducts: (...args: unknown[]) => listProducts(...args),
  deleteProduct: (...args: unknown[]) => deleteProduct(...args),
}));
vi.mock("../../../../lib/admin/categories", () => ({
  listCategories: (...args: unknown[]) => listCategories(...args),
}));

const product = {
  id: "11111111-1111-4111-8111-111111111111",
  categoryId: "22222222-2222-4222-8222-222222222222",
  name: "Mesa",
  slug: "mesa",
  description: "",
  attributes: {},
};

function renderPage() {
  return render(
    <ToastProvider>
      <ProductsPage />
    </ToastProvider>,
  );
}

describe("ProductsPage with real BFF clients", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listCategories.mockResolvedValue([
      {
        id: product.categoryId,
        name: "Comedor",
        slug: "comedor",
        attributes: [],
      },
    ]);
    listProducts.mockResolvedValue([product]);
    deleteProduct.mockResolvedValue(undefined);
  });

  it("shows loading, then Product data and id-based edit links", async () => {
    let complete: (value: unknown[]) => void = () => {};
    listProducts.mockReturnValue(
      new Promise((resolve) => {
        complete = resolve;
      }),
    );
    renderPage();
    expect(document.querySelector(".animate-pulse")).toBeInTheDocument();
    complete([product]);
    expect(await screen.findAllByText("Mesa")).toHaveLength(2);
    expect(screen.getAllByText("Comedor").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Editar" })[0]).toHaveAttribute(
      "href",
      `/admin/products/${product.id}`,
    );
  });

  it("shows empty and error states", async () => {
    listProducts.mockResolvedValue([]);
    const empty = renderPage();
    expect(await screen.findByText("No hay productos")).toBeInTheDocument();
    empty.unmount();
    listProducts.mockRejectedValue(new Error("offline"));
    renderPage();
    expect(
      await screen.findByText("Error al cargar productos"),
    ).toBeInTheDocument();
  });

  it("deletes only after confirmation, then removes the row", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("Mesa");
    await user.click(screen.getAllByRole("button", { name: "Eliminar" })[0]);
    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText(/no se eliminarán los datos físicamente/i),
    ).toBeInTheDocument();
    expect(deleteProduct).not.toHaveBeenCalled();
    await user.click(
      within(dialog).getByRole("button", { name: "Sí, eliminar producto" }),
    );
    expect(deleteProduct).toHaveBeenCalledWith(product.id);
    expect(
      await screen.findByText(/retirado del catálogo/),
    ).toBeInTheDocument();
    expect(screen.getByText("No hay productos")).toBeInTheDocument();
  });
});
