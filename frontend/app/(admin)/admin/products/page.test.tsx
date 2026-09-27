import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ProductsPage from "./page";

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
      <div role="dialog">
        <h2>{title}</h2>
        {description && <p>{description}</p>}
        {children}
      </div>
    ) : null,
}));

import { ToastProvider } from "../../../../components/ui/toast";

describe("ProductsPage (Presentational)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the product list with edit links using product id", () => {
    render(
      <ToastProvider>
        <ProductsPage />
      </ToastProvider>
    );
    expect(
      screen.getAllByText("Silla de comedor de roble").length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("Comedor").length).toBeGreaterThan(0);

    // Desktop edit links should use product.id, not slug
    const editLinks = screen.getAllByRole("link", { name: "Editar" });
    expect(editLinks[0]).toHaveAttribute("href", "/admin/products/1");
  });

  it("opens delete dialog and shows contextual confirmation", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <ProductsPage />
      </ToastProvider>
    );

    const deleteBtns = screen.getAllByRole("button", { name: "Eliminar" });
    await user.click(deleteBtns[0]);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(
      screen.getByText(/¿Estás seguro de que deseas eliminar el producto/),
    ).toBeInTheDocument();
  });

  it("shows success toast after deleting a product", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <ProductsPage />
      </ToastProvider>
    );

    const deleteBtns = screen.getAllByRole("button", { name: "Eliminar" });
    await user.click(deleteBtns[0]);
    await user.click(
      screen.getByRole("button", { name: "Sí, eliminar producto" }),
    );

    expect(
      await screen.findByText(/retirado del catálogo/),
    ).toBeInTheDocument();
  });
});
