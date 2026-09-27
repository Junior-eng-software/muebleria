import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ProductsPage from "./page";

vi.mock("../../../../components/ui/modal", () => ({
  Modal: ({ isOpen, title, description, children }: { isOpen: boolean; title: string; description?: string; children: React.ReactNode }) => 
    isOpen ? (
      <div role="dialog">
        <h2>{title}</h2>
        {description && <p>{description}</p>}
        {children}
      </div>
    ) : null,
}));

describe("ProductsPage (Presentational)", () => {
  it("renders the product list", () => {
    render(<ProductsPage />);
    expect(screen.getAllByText("Silla de comedor de roble").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Comedor").length).toBeGreaterThan(0);
  });

  it("opens delete dialog when clicking delete", async () => {
    const user = userEvent.setup();
    render(<ProductsPage />);
    
    // desktop and mobile views both have a delete button, we pick the first one
    const deleteBtns = screen.getAllByRole("button", { name: "Eliminar" });
    await user.click(deleteBtns[0]);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/¿Estás seguro de que deseas eliminar el producto/)).toBeInTheDocument();
  });
});
