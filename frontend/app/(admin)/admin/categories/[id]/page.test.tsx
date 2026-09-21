import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "../../../../../lib/api";
import {
  addAttributeDefinition,
  getCategory,
  removeAttributeDefinition,
  updateAttributeDefinition,
  updateCategory,
} from "../../../../../lib/admin/categories";
import EditCategoryPage from "./page";

const replace = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("../../../../../components/ui/modal", () => ({
  Modal: ({
    isOpen,
    children,
    title,
  }: {
    isOpen: boolean;
    children: React.ReactNode;
    title: string;
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        {children}
      </div>
    ) : null,
}));
vi.mock("../../../../../lib/admin/categories", () => ({
  addAttributeDefinition: vi.fn(),
  getCategory: vi.fn(),
  removeAttributeDefinition: vi.fn(),
  updateAttributeDefinition: vi.fn(),
  updateCategory: vi.fn(),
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

function renderPage() {
  return render(<EditCategoryPage params={{ id: "category-id" }} />);
}

describe("EditCategoryPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads the category by id and updates its allowed fields", async () => {
    vi.mocked(getCategory).mockResolvedValue(category);
    vi.mocked(updateCategory).mockResolvedValue({
      ...category,
      name: "Sillas premium",
    });
    const user = userEvent.setup();
    renderPage();

    expect(screen.getByText("Cargando categoría...")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("Sillas")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Nombre de la categoría"));
    await user.type(
      screen.getByLabelText("Nombre de la categoría"),
      "Sillas premium",
    );
    await user.click(screen.getByRole("button", { name: "Guardar categoría" }));

    await waitFor(() =>
      expect(updateCategory).toHaveBeenCalledWith("category-id", {
        name: "Sillas premium",
        slug: "sillas",
      }),
    );
  });

  it("shows not found and conflict feedback without exposing implementation details", async () => {
    vi.mocked(getCategory).mockRejectedValueOnce(new ApiError(404));
    renderPage();
    expect(
      await screen.findByText("Categoría no encontrada"),
    ).toBeInTheDocument();

    vi.mocked(getCategory).mockResolvedValueOnce(category);
    vi.mocked(updateCategory).mockRejectedValueOnce(
      new ApiError(409, undefined, { error: "Category slug already exists." }),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findByDisplayValue("Sillas");
    await user.click(screen.getByRole("button", { name: "Guardar categoría" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Category slug already exists.",
    );
  });

  it("creates, updates, and removes attributes while preserving a stable key", async () => {
    vi.mocked(getCategory).mockResolvedValue(category);
    vi.mocked(addAttributeDefinition).mockResolvedValue({
      ...category,
      attributes: [
        ...category.attributes,
        { key: "color", name: "Color", dataType: "Text", isFilterable: false },
      ],
    });
    vi.mocked(updateAttributeDefinition).mockResolvedValue({
      ...category,
      attributes: [{ ...category.attributes[0], name: "Material principal" }],
    });
    vi.mocked(removeAttributeDefinition).mockResolvedValue();
    const user = userEvent.setup();
    renderPage();

    await screen.findAllByText("Material");
    await user.click(screen.getByRole("button", { name: "Añadir atributo" }));
    await user.type(
      screen.getByLabelText("Key (Identificador estable)"),
      "color",
    );
    await user.type(
      screen.getByLabelText("Nombre (Visible para el usuario)"),
      "Color",
    );
    await user.selectOptions(screen.getByLabelText("Tipo de dato"), "Text");
    await user.click(screen.getByRole("button", { name: "Guardar atributo" }));
    await waitFor(() =>
      expect(addAttributeDefinition).toHaveBeenCalledWith("category-id", {
        key: "color",
        name: "Color",
        dataType: "Text",
        isFilterable: false,
      }),
    );

    await user.click(screen.getAllByRole("button", { name: "Editar" })[0]);
    expect(screen.getByLabelText("Key (Identificador estable)")).toBeDisabled();
    await user.clear(screen.getByLabelText("Nombre (Visible para el usuario)"));
    await user.type(
      screen.getByLabelText("Nombre (Visible para el usuario)"),
      "Material principal",
    );
    await user.click(screen.getByRole("button", { name: "Guardar atributo" }));
    await waitFor(() =>
      expect(updateAttributeDefinition).toHaveBeenCalledWith(
        "category-id",
        "material",
        {
          name: "Material principal",
          dataType: "Text",
          isFilterable: true,
        },
      ),
    );

    await user.click(screen.getAllByRole("button", { name: "Retirar" })[0]);
    await user.click(
      screen.getByRole("button", { name: "Sí, retirar atributo" }),
    );
    await waitFor(() =>
      expect(removeAttributeDefinition).toHaveBeenCalledWith(
        "category-id",
        "material",
      ),
    );
  });

  it("keeps a future attribute conflict visible in the confirmation dialog", async () => {
    vi.mocked(getCategory).mockResolvedValue(category);
    vi.mocked(removeAttributeDefinition).mockRejectedValue(
      new ApiError(409, undefined, { error: "Attribute is in use." }),
    );
    const user = userEvent.setup();
    renderPage();

    await screen.findAllByText("Material");
    await user.click(screen.getAllByRole("button", { name: "Retirar" })[0]);
    await user.click(
      screen.getByRole("button", { name: "Sí, retirar atributo" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Attribute is in use.",
    );
  });
});
