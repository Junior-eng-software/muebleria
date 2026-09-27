import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi, Mock } from "vitest";

import { ProductForm, reconcileAttributes } from "./product-form";
import { CategoryBasicInfo } from "./product-general-section";
import { AttributeDefinition } from "./product-attributes-section";

vi.mock("../../ui/modal", () => ({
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

import { ToastProvider } from "../../ui/toast";

const renderWithToast = (ui: React.ReactElement) => {
  return render(<ToastProvider>{ui}</ToastProvider>);
};

const categories: CategoryBasicInfo[] = [
  { id: "c1", name: "Dormitorio" },
  { id: "c2", name: "Sala" },
  { id: "c3", name: "Comedor" },
];

const allAttributesDefs: Record<string, AttributeDefinition[]> = {
  c1: [{ key: "material", name: "Material", dataType: "Text" }],
  c2: [
    { key: "material", name: "Material", dataType: "Text" },
    { key: "tapizado", name: "Es tapizado", dataType: "Boolean" },
  ],
  c3: [
    { key: "material", name: "Material", dataType: "Text" },
    { key: "ancho", name: "Ancho (cm)", dataType: "Number" },
  ],
};

describe("ProductForm — Category change with attributes", () => {
  let onSubmit: Mock;
  let onCancel: Mock;

  beforeEach(() => {
    vi.clearAllMocks();
    onSubmit = vi.fn();
    onCancel = vi.fn();
  });

  it("shows confirmation dialog when changing category after filling attributes", async () => {
    const user = userEvent.setup();
    renderWithToast(
      <ProductForm
        categories={categories}
        allAttributesDefs={allAttributesDefs}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />,
    );

    // 1. Select Comedor
    await user.selectOptions(screen.getByLabelText("Categoría"), "c3");
    // 2. Fill Material attribute
    const materialInput = screen.getByLabelText(/Material/);
    await user.type(materialInput, "Roble");

    // 3. Try to change to Sala — dialog must appear
    await user.selectOptions(screen.getByLabelText("Categoría"), "c2");
    expect(
      screen.getByRole("dialog", { name: "Cambiar categoría" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/atributos actuales pueden dejar de ser compatibles/),
    ).toBeInTheDocument();
  });

  it("Cancelar preserves category and attribute values", async () => {
    const user = userEvent.setup();
    renderWithToast(
      <ProductForm
        categories={categories}
        allAttributesDefs={allAttributesDefs}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />,
    );

    await user.selectOptions(screen.getByLabelText("Categoría"), "c3");
    const materialInput = screen.getByLabelText(/Material/);
    await user.type(materialInput, "Roble");

    // Try to change
    await user.selectOptions(screen.getByLabelText("Categoría"), "c2");
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    // Cancel
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    // Category stays Comedor
    expect(
      (screen.getByLabelText("Categoría") as HTMLSelectElement).value,
    ).toBe("c3");
    // Material stays Roble
    expect(screen.getByLabelText(/Material/)).toHaveValue("Roble");
    // Ancho (Comedor attr) should still be visible
    expect(screen.getByLabelText(/Ancho/)).toBeInTheDocument();
  });

  it("Cambiar categoría confirms the change and keeps compatible attributes while removing others", async () => {
    const user = userEvent.setup();
    renderWithToast(
      <ProductForm
        categories={categories}
        allAttributesDefs={allAttributesDefs}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />,
    );

    // Initial select: Comedor
    await user.selectOptions(screen.getByLabelText("Categoría"), "c3");
    // Comedor has: Material (Text), Ancho (Number)
    await user.type(screen.getByLabelText(/Material/), "Roble");
    await user.type(screen.getByLabelText(/Ancho/), "120");

    // Try to change to Sala (has Material (Text) and Es tapizado (Boolean))
    await user.selectOptions(screen.getByLabelText("Categoría"), "c2");

    // Confirm
    const dialog = screen.getByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Cambiar categoría" }),
    );

    // Category should now be Sala
    expect(
      (screen.getByLabelText("Categoría") as HTMLSelectElement).value,
    ).toBe("c2");

    // Compatible attribute (Material) is kept
    expect(screen.getByLabelText(/Material/)).toHaveValue("Roble");

    // Incompatible attribute (Ancho) is gone
    expect(screen.queryByLabelText(/Ancho/)).not.toBeInTheDocument();

    // New attribute (Es tapizado) appears empty (false/unselected for Boolean)
    expect(screen.getByLabelText(/Es tapizado/)).toBeInTheDocument();

    // Toast feedback appears
    expect(
      await screen.findByText(/Categoría actualizada/i),
    ).toBeInTheDocument();
  });
});

describe("reconcileAttributes (pure function)", () => {
  it("keeps value if key and dataType match", () => {
    const oldDefs: AttributeDefinition[] = [
      { key: "mat", name: "Material", dataType: "Text" },
    ];
    const newDefs: AttributeDefinition[] = [
      { key: "mat", name: "Material", dataType: "Text" },
    ];
    const vals = { mat: "Madera" };
    expect(reconcileAttributes(oldDefs, newDefs, vals)).toEqual({
      mat: "Madera",
    });
  });

  it("discards value if key matches but dataType differs", () => {
    const oldDefs: AttributeDefinition[] = [
      { key: "medida", name: "Medida", dataType: "Text" },
    ];
    const newDefs: AttributeDefinition[] = [
      { key: "medida", name: "Medida", dataType: "Number" },
    ];
    const vals = { medida: "100" };
    expect(reconcileAttributes(oldDefs, newDefs, vals)).toEqual({});
  });

  it("discards value if key does not exist in new definitions", () => {
    const oldDefs: AttributeDefinition[] = [
      { key: "ancho", name: "Ancho", dataType: "Number" },
    ];
    const newDefs: AttributeDefinition[] = [
      { key: "alto", name: "Alto", dataType: "Number" },
    ];
    const vals = { ancho: "120" };
    expect(reconcileAttributes(oldDefs, newDefs, vals)).toEqual({});
  });
});

describe("ProductForm — Unsaved changes guard", () => {
  let onSubmit: Mock;
  let onCancel: Mock;

  beforeEach(() => {
    vi.clearAllMocks();
    onSubmit = vi.fn();
    onCancel = vi.fn();
  });

  it("shows discard dialog when cancelling with dirty form", async () => {
    const user = userEvent.setup();
    renderWithToast(
      <ProductForm
        categories={categories}
        allAttributesDefs={allAttributesDefs}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />,
    );

    // Make the form dirty
    await user.type(screen.getByLabelText("Nombre del producto"), "Mesa");

    // Press Cancel
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(
      screen.getByRole("dialog", { name: "Descartar cambios" }),
    ).toBeInTheDocument();
  });

  it("Seguir editando keeps all data", async () => {
    const user = userEvent.setup();
    renderWithToast(
      <ProductForm
        categories={categories}
        allAttributesDefs={allAttributesDefs}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />,
    );

    await user.type(screen.getByLabelText("Nombre del producto"), "Mesa");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    // Seguir editando
    await user.click(screen.getByRole("button", { name: "Seguir editando" }));
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Nombre del producto")).toHaveValue("Mesa");
  });

  it("Descartar cambios calls onCancel", async () => {
    const user = userEvent.setup();
    renderWithToast(
      <ProductForm
        categories={categories}
        allAttributesDefs={allAttributesDefs}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />,
    );

    await user.type(screen.getByLabelText("Nombre del producto"), "Mesa");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await user.click(screen.getByRole("button", { name: "Descartar cambios" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("does not show dialog when cancelling a clean form", async () => {
    const user = userEvent.setup();
    renderWithToast(
      <ProductForm
        categories={categories}
        allAttributesDefs={allAttributesDefs}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
