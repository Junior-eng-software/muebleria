import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "../../../../lib/api";
import {
  deleteCategory,
  listCategories,
} from "../../../../lib/admin/categories";
import CategoriesPage from "./page";

vi.mock("../../../../components/ui/modal", () => ({
  Modal: ({
    isOpen,
    children,
  }: {
    isOpen: boolean;
    children: React.ReactNode;
  }) => (isOpen ? <div role="dialog">{children}</div> : null),
}));

vi.mock("../../../../lib/admin/categories", () => ({
  deleteCategory: vi.fn(),
  listCategories: vi.fn(),
}));

const category = {
  id: "category-id",
  name: "Sillas",
  slug: "sillas",
  attributes: [
    {
      key: "material",
      name: "Material",
      dataType: "Text" as const,
      isFilterable: true,
    },
  ],
};

describe("CategoriesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows loaded categories and uses their id for detail navigation", async () => {
    vi.mocked(listCategories).mockResolvedValue([category]);
    render(<CategoriesPage />);

    expect((await screen.findAllByText("Sillas")).length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("link", { name: "Editar / Atributos" })[0],
    ).toHaveAttribute("href", "/admin/categories/category-id");
    expect(
      screen.getByRole("link", { name: "Nueva categoría" }),
    ).toHaveAttribute("href", "/admin/categories/new");
  });

  it("keeps the approved loading, empty, and controlled error states", async () => {
    const pending = new Promise<(typeof category)[]>((resolve) =>
      setTimeout(() => resolve([]), 0),
    );
    vi.mocked(listCategories).mockReturnValueOnce(pending);
    const { unmount } = render(<CategoriesPage />);
    expect(screen.getByText("Cargando categorías...")).toBeInTheDocument();
    expect(
      await screen.findByText("No hay categorías creadas todavía."),
    ).toBeInTheDocument();
    unmount();

    vi.mocked(listCategories).mockRejectedValueOnce(new ApiError(500));
    render(<CategoriesPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "servicio no está disponible",
    );
  });

  it("requires confirmation before a soft delete and removes the row after 204", async () => {
    vi.mocked(listCategories).mockResolvedValue([category]);
    vi.mocked(deleteCategory).mockResolvedValue();
    const user = userEvent.setup();
    render(<CategoriesPage />);

    await screen.findAllByText("Sillas");
    await user.click(screen.getAllByRole("button", { name: "Eliminar" })[0]);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(deleteCategory).not.toHaveBeenCalled();

    await user.click(screen.getAllByRole("button", { name: "Eliminar" })[0]);
    await user.click(
      screen.getByRole("button", { name: "Sí, eliminar categoría" }),
    );

    await waitFor(() =>
      expect(deleteCategory).toHaveBeenCalledWith("category-id"),
    );
    await waitFor(() =>
      expect(screen.queryAllByText("Sillas")).toHaveLength(0),
    );
  });
});
