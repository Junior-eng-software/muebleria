import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProductEditorPage } from "./product-editor-page";
import { ToastProvider } from "../../ui/toast";
import { AdminNavigationGuardProvider } from "../shell/admin-navigation-guard";

const getProduct = vi.fn();
const listProductPhotos = vi.fn();
const updateProduct = vi.fn();
const createProduct = vi.fn();
const getUploadSignature = vi.fn();
const registerProductPhoto = vi.fn();
const uploadToCloudinary = vi.fn();
const listCategories = vi.fn();
const routerPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPush, replace: vi.fn() }),
}));
vi.mock("../../../lib/admin/categories", () => ({
  listCategories: (...args: unknown[]) => listCategories(...args),
}));
vi.mock("../../../lib/admin/products", () => ({
  getProduct: (...args: unknown[]) => getProduct(...args),
  listProductPhotos: (...args: unknown[]) => listProductPhotos(...args),
  updateProduct: (...args: unknown[]) => updateProduct(...args),
  createProduct: (...args: unknown[]) => createProduct(...args),
  getUploadSignature: (...args: unknown[]) => getUploadSignature(...args),
  registerProductPhoto: (...args: unknown[]) => registerProductPhoto(...args),
  deleteProductPhoto: vi.fn(),
}));
vi.mock("../../../lib/admin/upload-product-photo", () => ({
  uploadToCloudinary: (...args: unknown[]) => uploadToCloudinary(...args),
}));

const product = {
  id: "11111111-1111-4111-8111-111111111111",
  categoryId: "22222222-2222-4222-8222-222222222222",
  name: "Mesa",
  slug: "mesa",
  description: "Roble",
  attributes: { ancho: 120, visible: true },
};

function renderEditor(productId?: string) {
  return render(
    <ToastProvider>
      <AdminNavigationGuardProvider>
        <ProductEditorPage productId={productId} />
      </AdminNavigationGuardProvider>
    </ToastProvider>,
  );
}

describe("ProductEditorPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProduct.mockResolvedValue(product);
    listProductPhotos.mockResolvedValue([
      {
        id: "33333333-3333-4333-8333-333333333333",
        productId: product.id,
        secureUrl: "https://res.cloudinary.com/demo/image/upload/mesa.png",
        publicId: "muebleria/products/mesa",
        partLabel: "Frontal",
        sortOrder: 0,
      },
    ]);
    listCategories.mockResolvedValue([
      {
        id: product.categoryId,
        name: "Comedor",
        slug: "comedor",
        attributes: [
          {
            key: "ancho",
            name: "Ancho",
            dataType: "Number",
            isFilterable: false,
          },
          {
            key: "visible",
            name: "Visible",
            dataType: "Boolean",
            isFilterable: false,
          },
        ],
      },
    ]);
    updateProduct.mockImplementation(async (_id, input) => ({
      id: product.id,
      ...input,
    }));
    createProduct.mockImplementation(async (input) => ({
      id: product.id,
      ...input,
    }));
    getUploadSignature.mockResolvedValue({
      uploadUrl: "https://api.cloudinary.com/v1_1/demo/image/upload",
    });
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

  it("hydrates Product and photos by productId, then PUTs typed changes", async () => {
    const user = userEvent.setup();
    renderEditor(product.id);
    expect(screen.getByText(/Cargando producto/)).toBeInTheDocument();
    expect(await screen.findByLabelText("Nombre del producto")).toHaveValue(
      "Mesa",
    );
    expect(screen.getByLabelText(/Ancho/)).toHaveValue(120);
    expect(screen.getByLabelText(/Visible/)).toBeChecked();
    expect(screen.getByText("Parte")).toBeInTheDocument();
    expect(screen.getByText("Frontal")).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "Parte (opcional)" }),
    ).not.toBeInTheDocument();
    const photosSection = document.getElementById("product-photos")!;
    const scrollIntoView = vi.fn();
    Object.defineProperty(photosSection, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });
    await user.click(
      screen.getByRole("button", { name: "Fotografías (pendiente)" }),
    );
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(routerPush).not.toHaveBeenCalled();
    // The contract is a typed PUT after hydration, not per-key scheduling.
    const name = screen.getByLabelText("Nombre del producto");
    await user.clear(name);
    await user.paste("Mesa nueva");
    expect(
      screen.getByRole("button", { name: "Guardar cambios" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Crear producto" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(updateProduct).toHaveBeenCalledOnce());
    expect(updateProduct).toHaveBeenCalledWith(product.id, {
      categoryId: product.categoryId,
      name: "Mesa nueva",
      slug: "mesa",
      description: "Roble",
      attributes: { ancho: 120, visible: true },
    });
    expect(getProduct).toHaveBeenCalledWith(product.id);
    expect(listProductPhotos).toHaveBeenCalledWith(product.id);
    expect(routerPush).not.toHaveBeenCalled();
    expect(
      screen.getByRole("heading", { name: "Editar producto" }),
    ).toBeInTheDocument();
  });

  it("navigates to the list after a complete create without photos", async () => {
    const user = userEvent.setup();
    renderEditor();
    expect(
      await screen.findByRole("button", { name: "Crear producto" }),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText("Nombre del producto"), "Mesa");
    await user.type(screen.getByLabelText("Slug"), "mesa");
    await user.selectOptions(
      screen.getByLabelText("Categoría"),
      product.categoryId,
    );
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    await waitFor(() =>
      expect(routerPush).toHaveBeenCalledWith("/admin/products"),
    );
    expect(createProduct).toHaveBeenCalledOnce();
    expect(
      screen.getByText("Producto creado correctamente."),
    ).toBeInTheDocument();
    expect(getProduct).not.toHaveBeenCalled();
  });

  it("navigates to the list only after every pending photo registers", async () => {
    const user = userEvent.setup();
    renderEditor();
    await screen.findByRole("button", { name: "Crear producto" });
    await user.type(screen.getByLabelText("Nombre del producto"), "Mesa");
    await user.type(screen.getByLabelText("Slug"), "mesa");
    await user.selectOptions(
      screen.getByLabelText("Categoría"),
      product.categoryId,
    );
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: {
        files: [new File(["png"], "photo.png", { type: "image/png" })],
      },
    });
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    await waitFor(() =>
      expect(routerPush).toHaveBeenCalledWith("/admin/products"),
    );
    expect(registerProductPhoto).toHaveBeenCalledWith(
      product.id,
      expect.any(Object),
    );
    expect(createProduct).toHaveBeenCalledOnce();
  });

  it("keeps the partial create mounted in edit mode and preserves the product id", async () => {
    const user = userEvent.setup();
    getUploadSignature.mockRejectedValueOnce(new Error("Firma no disponible."));
    renderEditor();
    await screen.findByRole("button", { name: "Crear producto" });
    await user.type(screen.getByLabelText("Nombre del producto"), "Mesa");
    await user.type(screen.getByLabelText("Slug"), "mesa");
    await user.selectOptions(
      screen.getByLabelText("Categoría"),
      product.categoryId,
    );
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: {
        files: [new File(["png"], "photo.png", { type: "image/png" })],
      },
    });
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    expect(
      await screen.findByText(/Producto guardado. 1 fotografía/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Editar producto" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Guardar cambios" }),
    ).toBeInTheDocument();
    expect(routerPush).not.toHaveBeenCalled();
    expect(createProduct).toHaveBeenCalledOnce();
    expect(getUploadSignature).toHaveBeenCalledWith(
      product.id,
      expect.any(Object),
    );
  });
});
