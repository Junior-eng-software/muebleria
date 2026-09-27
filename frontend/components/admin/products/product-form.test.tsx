import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProductForm, reconcileAttributes } from "./product-form";
import { ToastProvider } from "../../ui/toast";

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
import type { Category } from "../../../lib/admin/categories";
import { ApiError } from "../../../lib/api";

const createProduct = vi.fn();
const updateProduct = vi.fn();
const getUploadSignature = vi.fn();
const registerProductPhoto = vi.fn();
const uploadToCloudinary = vi.fn();
vi.mock("../../../lib/admin/products", () => ({
  createProduct: (...args: unknown[]) => createProduct(...args),
  updateProduct: (...args: unknown[]) => updateProduct(...args),
  getUploadSignature: (...args: unknown[]) => getUploadSignature(...args),
  registerProductPhoto: (...args: unknown[]) => registerProductPhoto(...args),
  deleteProductPhoto: vi.fn(),
}));
vi.mock("../../../lib/admin/upload-product-photo", () => ({
  uploadToCloudinary: (...args: unknown[]) => uploadToCloudinary(...args),
}));

const categoryOne = "11111111-1111-4111-8111-111111111111";
const categoryTwo = "22222222-2222-4222-8222-222222222222";
const productId = "33333333-3333-4333-8333-333333333333";
const categories: Category[] = [
  {
    id: categoryOne,
    name: "Comedor",
    slug: "comedor",
    attributes: [
      {
        key: "material",
        name: "Material",
        dataType: "Text",
        isFilterable: false,
      },
      { key: "ancho", name: "Ancho", dataType: "Number", isFilterable: false },
      {
        key: "tapizado",
        name: "Tapizado",
        dataType: "Boolean",
        isFilterable: false,
      },
    ],
  },
  {
    id: categoryTwo,
    name: "Sala",
    slug: "sala",
    attributes: [
      {
        key: "material",
        name: "Material",
        dataType: "Text",
        isFilterable: false,
      },
      { key: "ancho", name: "Ancho", dataType: "Text", isFilterable: false },
    ],
  },
];
const savedProduct = {
  id: productId,
  categoryId: categoryOne,
  name: "Mesa",
  slug: "mesa",
  description: "",
  attributes: {},
};

function renderForm(
  props: Partial<React.ComponentProps<typeof ProductForm>> = {},
) {
  return render(
    <ToastProvider>
      <ProductForm categories={categories} onCancel={vi.fn()} {...props} />
    </ToastProvider>,
  );
}

describe("ProductForm integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createProduct.mockImplementation(async (input) => ({
      id: productId,
      ...input,
    }));
    updateProduct.mockImplementation(async (_id, input) => ({
      id: productId,
      ...input,
    }));
    getUploadSignature.mockResolvedValue({ uploadUrl: "https://api.cloudinary.com/v1_1/demo/image/upload" });
    uploadToCloudinary.mockResolvedValue({
      publicId: "products/mesa/photo",
      secureUrl: "https://res.cloudinary.com/demo/image/upload/photo.png",
      version: 1,
      signature: "response-signature",
      partLabel: null,
      sortOrder: 0,
    });
    registerProductPhoto.mockResolvedValue({
      id: "44444444-4444-4444-8444-444444444444",
      secureUrl: "https://res.cloudinary.com/demo/image/upload/photo.png",
      partLabel: null,
      sortOrder: 0,
    });
    globalThis.URL.createObjectURL = vi.fn(() => "blob:pending-product-photo");
    globalThis.URL.revokeObjectURL = vi.fn();
  });

  it("uses RHF/Zod and sends typed primitive attributes to Product BFF", async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    expect(createProduct).not.toHaveBeenCalled();
    expect(
      await screen.findByText("El nombre es obligatorio."),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText("Nombre del producto"), "Mesa");
    await user.type(screen.getByLabelText("Slug"), "mesa");
    await user.selectOptions(screen.getByLabelText("Categoría"), categoryOne);
    await user.type(screen.getByLabelText(/Material/), "Roble");
    await user.type(screen.getByLabelText(/Ancho/), "120.5");
    await user.click(screen.getByLabelText(/Tapizado/));
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    await waitFor(() => expect(createProduct).toHaveBeenCalledOnce());
    expect(createProduct.mock.calls[0][0]).toEqual({
      categoryId: categoryOne,
      name: "Mesa",
      slug: "mesa",
      description: "",
      attributes: { material: "Roble", ancho: 120.5, tapizado: true },
    });
  });

  it("preserves compatible category attributes only after confirmation", async () => {
    const user = userEvent.setup();
    renderForm({
      initialProduct: {
        ...savedProduct,
        attributes: { material: "Roble", ancho: 120 },
      },
    });
    await user.selectOptions(screen.getByLabelText("Categoría"), categoryTwo);
    const dialog = screen.getByRole("dialog", { name: "Cambiar categoría" });
    expect(screen.getByLabelText(/Material/)).toHaveValue("Roble");
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(screen.getByLabelText("Categoría")).toHaveValue(categoryOne);
    expect(screen.getByLabelText(/Ancho/)).toHaveValue(120);
    await user.selectOptions(screen.getByLabelText("Categoría"), categoryTwo);
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Cambiar categoría",
      }),
    );
    expect(screen.getByLabelText("Categoría")).toHaveValue(categoryTwo);
    expect(screen.getByLabelText(/Material/)).toHaveValue("Roble");
    expect(screen.getByLabelText(/Ancho/)).toHaveValue("");
    expect(
      await screen.findByText(/Categoría actualizada/),
    ).toBeInTheDocument();
  });

  it("does not recreate Product after photo signing failure", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const onPersisted = vi.fn();
    getUploadSignature.mockRejectedValue(new Error("Firma no disponible."));
    renderForm({ onSaved, onPersisted });
    await user.type(screen.getByLabelText("Nombre del producto"), "Mesa");
    await user.type(screen.getByLabelText("Slug"), "mesa");
    await user.selectOptions(screen.getByLabelText("Categoría"), categoryOne);
    const fileInput = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File(["png"], "foto.png", { type: "image/png" })] },
    });
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    expect(
      await screen.findByText(/Producto guardado. 1 fotografía/),
    ).toBeInTheDocument();
    expect(createProduct).toHaveBeenCalledOnce();
    expect(getUploadSignature).toHaveBeenCalledOnce();
    expect(onPersisted).toHaveBeenCalledWith(productId);
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Crear producto" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(getUploadSignature).toHaveBeenCalledTimes(2));
    expect(createProduct).toHaveBeenCalledOnce();
    expect(updateProduct).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("completes create with a photo before calling onSaved", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    renderForm({ onSaved });
    await user.type(screen.getByLabelText("Nombre del producto"), "Mesa");
    await user.type(screen.getByLabelText("Slug"), "mesa");
    await user.selectOptions(screen.getByLabelText("Categoría"), categoryOne);
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [new File(["png"], "foto.png", { type: "image/png" })] },
    });

    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: productId }));
    expect(getUploadSignature).toHaveBeenCalledWith(productId, expect.any(Object));
    expect(uploadToCloudinary).toHaveBeenCalledOnce();
    expect(registerProductPhoto).toHaveBeenCalledWith(productId, expect.any(Object));
    expect(createProduct).toHaveBeenCalledOnce();
  });

  it("updates the persisted Product after a partial photo failure without another create or upload", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    registerProductPhoto.mockRejectedValueOnce(new Error("Registro pendiente."));
    renderForm({ onSaved });
    await user.type(screen.getByLabelText("Nombre del producto"), "Mesa");
    await user.type(screen.getByLabelText("Slug"), "mesa");
    await user.selectOptions(screen.getByLabelText("Categoría"), categoryOne);
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [new File(["png"], "foto.png", { type: "image/png" })] },
    });
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    expect(await screen.findByText(/Producto guardado. 1 fotografía/)).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Nombre del producto"), " nueva");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(updateProduct).toHaveBeenCalledWith(productId, expect.objectContaining({ name: "Mesa nueva" }));
    expect(createProduct).toHaveBeenCalledOnce();
    expect(registerProductPhoto).toHaveBeenCalledTimes(2);
    expect(uploadToCloudinary).toHaveBeenCalledOnce();
    expect(getUploadSignature).toHaveBeenCalledOnce();
  });

  it("shows a visible slug conflict from the BFF without losing form data", async () => {
    const user = userEvent.setup();
    createProduct.mockRejectedValueOnce(new ApiError(409, undefined, {
      error: "A product with slug 'mesa' already exists.",
    }));
    renderForm();
    await user.type(screen.getByLabelText("Nombre del producto"), "Mesa");
    await user.type(screen.getByLabelText("Slug"), "mesa");
    await user.selectOptions(screen.getByLabelText("Categoría"), categoryOne);
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    expect(await screen.findAllByText(/slug ya está en uso/i)).not.toHaveLength(0);
    expect(screen.getByLabelText("Nombre del producto")).toHaveValue("Mesa");
  });

  it("tracks unsaved changes and warns without implying saved Product is removed", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    renderForm({ onCancel, initialProduct: savedProduct });
    await user.type(screen.getByLabelText("Nombre del producto"), " nueva");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(
      screen.getByRole("dialog", { name: "Descartar cambios" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Seguir editando" }));
    expect(onCancel).not.toHaveBeenCalled();
  });
});

describe("reconcileAttributes", () => {
  it("keeps only keys with the same dataType", () => {
    expect(
      reconcileAttributes(categories[0].attributes, categories[1].attributes, {
        material: "Roble",
        ancho: 120,
        tapizado: false,
      }),
    ).toEqual({ material: "Roble" });
  });
});
