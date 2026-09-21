import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "../../../../../lib/api";
import { createCategory } from "../../../../../lib/admin/categories";
import NewCategoryPage from "./page";

const replace = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("../../../../../lib/admin/categories", () => ({
  createCategory: vi.fn(),
}));

describe("NewCategoryPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates category input before sending it through the BFF client", async () => {
    const user = userEvent.setup();
    render(<NewCategoryPage />);

    await user.click(screen.getByRole("button", { name: "Guardar categoría" }));

    expect(
      await screen.findByText("El nombre es obligatorio."),
    ).toBeInTheDocument();
    expect(createCategory).not.toHaveBeenCalled();
  });

  it("creates a category and navigates to the id-based detail route", async () => {
    vi.mocked(createCategory).mockResolvedValue({
      id: "new-id",
      name: "Sillas",
      slug: "sillas",
      attributes: [],
    });
    const user = userEvent.setup();
    render(<NewCategoryPage />);

    await user.type(screen.getByLabelText("Nombre de la categoría"), "Sillas");
    await user.type(screen.getByLabelText("Slug"), "sillas");
    await user.click(screen.getByRole("button", { name: "Guardar categoría" }));

    await waitFor(() =>
      expect(createCategory).toHaveBeenCalledWith({
        name: "Sillas",
        slug: "sillas",
      }),
    );
    expect(replace).toHaveBeenCalledWith("/admin/categories/new-id");
  });

  it("shows safe validation and conflict feedback without a duplicate submit", async () => {
    let resolveRequest:
      | ((value: {
          id: string;
          name: string;
          slug: string;
          attributes: [];
        }) => void)
      | undefined;
    vi.mocked(createCategory).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );
    const user = userEvent.setup();
    render(<NewCategoryPage />);

    await user.type(screen.getByLabelText("Nombre de la categoría"), "Sillas");
    await user.click(screen.getByRole("button", { name: "Guardar categoría" }));
    expect(
      await screen.findByRole("button", { name: "Guardando..." }),
    ).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Guardando..." }));
    expect(createCategory).toHaveBeenCalledTimes(1);
    resolveRequest?.({
      id: "new-id",
      name: "Sillas",
      slug: "sillas",
      attributes: [],
    });
    await waitFor(() => expect(replace).toHaveBeenCalled());

    vi.mocked(createCategory).mockRejectedValueOnce(
      new ApiError(409, undefined, { error: "Category slug already exists." }),
    );
    await user.click(screen.getByRole("button", { name: "Guardar categoría" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Category slug already exists.",
    );
  });
});
