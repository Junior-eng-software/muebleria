import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProductForm, reconcileAttributes } from "./product-form";
import { ToastProvider } from "../../ui/toast";
import { AdminNavigationGuardProvider } from "../shell/admin-navigation-guard";
import { useAdminNavigationGuard } from "../shell/admin-navigation-guard";
import type { ReactNode } from "react";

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
  sibling?: ReactNode,
) {
  return render(
    <ToastProvider>
      <AdminNavigationGuardProvider>
        <ProductForm categories={categories} onCancel={vi.fn()} {...props} />
        {sibling}
      </AdminNavigationGuardProvider>
    </ToastProvider>,
  );
}

function NavigationProbe({ onNavigate }: { onNavigate: () => void }) {
  const { canNavigate } = useAdminNavigationGuard();
  return (
    <button
      type="button"
      onClick={(event) => {
        if (canNavigate(onNavigate, event.currentTarget)) onNavigate();
      }}
    >
      Ir a Productos
    </button>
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

  it("uses RHF/Zod and sends typed primitive attributes to Product BFF", async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    expect(createProduct).not.toHaveBeenCalled();
    expect(
      await screen.findByText("El nombre es obligatorio."),
    ).toBeInTheDocument();
    // Preserve actual input, RHF/Zod and submission assertions without a
    // scheduled wall-clock delay plus form rerender for every character.
    await user.click(screen.getByLabelText("Nombre del producto"));
    await user.paste("Mesa");
    await user.click(screen.getByLabelText("Slug"));
    await user.paste("mesa");
    await user.selectOptions(screen.getByLabelText("Categoría"), categoryOne);
    await user.click(screen.getByLabelText(/Material/));
    await user.paste("Roble");
    fireEvent.change(screen.getByLabelText(/Ancho/), {
      target: { value: "120.5" },
    });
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
    expect(
      screen.getByRole("button", { name: "Guardar cambios" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Crear producto" }),
    ).not.toBeInTheDocument();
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
    expect(onSaved).toHaveBeenCalledWith(
      expect.objectContaining({ id: productId }),
    );
    expect(getUploadSignature).toHaveBeenCalledWith(
      productId,
      expect.any(Object),
    );
    expect(uploadToCloudinary).toHaveBeenCalledOnce();
    expect(registerProductPhoto).toHaveBeenCalledWith(
      productId,
      expect.any(Object),
    );
    expect(createProduct).toHaveBeenCalledOnce();
  });

  it("updates the persisted Product after a partial photo failure without another create or upload", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    registerProductPhoto.mockRejectedValueOnce(
      new Error("Registro pendiente."),
    );
    renderForm({ onSaved });
    await user.type(screen.getByLabelText("Nombre del producto"), "Mesa");
    await user.type(screen.getByLabelText("Slug"), "mesa");
    await user.selectOptions(screen.getByLabelText("Categoría"), categoryOne);
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [new File(["png"], "foto.png", { type: "image/png" })] },
    });
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    expect(
      await screen.findByText(/Producto guardado. 1 fotografía/),
    ).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Guardar cambios" }),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText("Nombre del producto"), " nueva");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(updateProduct).toHaveBeenCalledWith(
      productId,
      expect.objectContaining({ name: "Mesa nueva" }),
    );
    expect(createProduct).toHaveBeenCalledOnce();
    expect(registerProductPhoto).toHaveBeenCalledTimes(2);
    expect(uploadToCloudinary).toHaveBeenCalledOnce();
    expect(getUploadSignature).toHaveBeenCalledOnce();
  });

  it("shows a visible slug conflict from the BFF without losing form data", async () => {
    const user = userEvent.setup();
    createProduct.mockRejectedValueOnce(
      new ApiError(409, undefined, {
        error: "A product with slug 'mesa' already exists.",
      }),
    );
    renderForm();
    await user.type(screen.getByLabelText("Nombre del producto"), "Mesa");
    await user.type(screen.getByLabelText("Slug"), "mesa");
    await user.selectOptions(screen.getByLabelText("Categoría"), categoryOne);
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    expect(await screen.findAllByText(/slug ya está en uso/i)).not.toHaveLength(
      0,
    );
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

  it("lets a clean edit cancel directly and does not save unchanged values", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    renderForm({ initialProduct: savedProduct, onCancel });
    const save = screen.getByRole("button", { name: "Guardar cambios" });
    expect(save).toBeDisabled();
    fireEvent.submit(save.closest("form")!);
    expect(updateProduct).not.toHaveBeenCalled();
    expect(
      screen.queryByText("Producto guardado correctamente."),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole("dialog", { name: "Descartar cambios" }),
    ).not.toBeInTheDocument();
  });

  it("keeps edits on cancel and discards only after confirmation", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    renderForm({ initialProduct: savedProduct, onCancel });
    await user.type(screen.getByLabelText("Nombre del producto"), " nueva");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Seguir editando" }));
    expect(screen.getByLabelText("Nombre del producto")).toHaveValue(
      "Mesa nueva",
    );
    expect(onCancel).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await user.click(screen.getByRole("button", { name: "Descartar cambios" }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("enables save for a real edit and disables it after reverting to defaults", async () => {
    const user = userEvent.setup();
    renderForm({ initialProduct: savedProduct });
    const name = screen.getByLabelText("Nombre del producto");
    const save = screen.getByRole("button", { name: "Guardar cambios" });
    expect(save).toBeDisabled();
    await user.type(name, " nueva");
    expect(save).toBeEnabled();
    await user.clear(name);
    await user.type(name, "Mesa");
    expect(save).toBeDisabled();
  });

  it("resets dirty state and disables save after a successful update", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    renderForm({ initialProduct: savedProduct, onCancel });
    const save = screen.getByRole("button", { name: "Guardar cambios" });
    await user.type(screen.getByLabelText("Nombre del producto"), " nueva");
    await user.click(save);
    await waitFor(() => expect(updateProduct).toHaveBeenCalledOnce());
    await waitFor(() => expect(save).toBeDisabled());
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole("dialog", { name: "Descartar cambios" }),
    ).not.toBeInTheDocument();
  });

  it("shares ProductForm dirty state with navigation and releases it after saving", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    renderForm(
      { initialProduct: savedProduct },
      <NavigationProbe onNavigate={onNavigate} />,
    );
    await user.type(screen.getByLabelText("Nombre del producto"), " nueva");
    await user.click(screen.getByRole("button", { name: "Ir a Productos" }));
    expect(onNavigate).not.toHaveBeenCalled();
    expect(
      screen.getByRole("dialog", { name: "Descartar cambios" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Seguir editando" }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Guardar cambios" }),
      ).toBeDisabled(),
    );
    await user.click(screen.getByRole("button", { name: "Ir a Productos" }));
    expect(onNavigate).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole("dialog", { name: "Descartar cambios" }),
    ).not.toBeInTheDocument();
  });

  it("keeps the edited value and dirty state when update fails", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    updateProduct.mockRejectedValueOnce(new Error("No se pudo guardar."));
    renderForm({ initialProduct: savedProduct, onCancel });
    const save = screen.getByRole("button", { name: "Guardar cambios" });
    await user.type(screen.getByLabelText("Nombre del producto"), " nueva");
    await user.click(save);
    await waitFor(() => expect(updateProduct).toHaveBeenCalledOnce());
    expect(screen.getByLabelText("Nombre del producto")).toHaveValue(
      "Mesa nueva",
    );
    expect(save).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(
      screen.getByRole("dialog", { name: "Descartar cambios" }),
    ).toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("enables save for a pending photo but disables it when the photo is removed", async () => {
    const user = userEvent.setup();
    renderForm({ initialProduct: savedProduct });
    const save = screen.getByRole("button", { name: "Guardar cambios" });
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [new File(["png"], "foto.png", { type: "image/png" })] },
    });
    expect(save).toBeEnabled();
    await user.click(
      screen.getByRole("button", { name: "Eliminar fotografía" }),
    );
    await user.click(
      within(
        screen.getByRole("dialog", { name: "Eliminar fotografía" }),
      ).getByRole("button", { name: "Eliminar fotografía" }),
    );
    await waitFor(() => expect(save).toBeDisabled());
  });
});

describe("ProductForm step navigation", () => {
  let observer: MockSectionObserver;

  class MockSectionObserver {
    readonly observed = new Set<Element>();
    readonly disconnect = vi.fn();
    readonly rootMargin: string | undefined;

    constructor(
      private readonly callback: IntersectionObserverCallback,
      options?: IntersectionObserverInit,
    ) {
      observer = this;
      this.rootMargin = options?.rootMargin;
    }

    observe = vi.fn((target: Element) => this.observed.add(target));
    unobserve = vi.fn((target: Element) => this.observed.delete(target));
    takeRecords = vi.fn(() => []);

    emit(changes: Array<[string, boolean]>) {
      this.callback(
        changes.map(([id, isIntersecting]) => {
          const target = document.getElementById(id)!;
          return {
            target,
            isIntersecting,
            boundingClientRect: target.getBoundingClientRect(),
            intersectionRatio: isIntersecting ? 1 : 0,
            intersectionRect: target.getBoundingClientRect(),
            rootBounds: null,
            time: 0,
          };
        }),
        this as unknown as IntersectionObserver,
      );
    }
  }

  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", MockSectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("observes stable section targets and disconnects on unmount", () => {
    const page = renderForm();
    const ids = ["product-general", "product-attributes", "product-photos"];
    expect(ids.map((id) => document.querySelectorAll(`#${id}`).length)).toEqual(
      [1, 1, 1],
    );
    expect([...observer.observed].map((element) => element.id)).toEqual(ids);
    expect(observer.rootMargin).toBe("-15% 0px -50% 0px");
    for (const id of ids) {
      expect(document.getElementById(id)).toHaveClass("scroll-mt-20");
    }
    page.unmount();
    expect(observer.disconnect).toHaveBeenCalledOnce();
  });

  it("scrolls each desktop control to its matching section without leaving the form", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: false })),
    );
    const onCancel = vi.fn();
    const onNavigate = vi.fn();
    renderForm(
      { initialProduct: savedProduct, onCancel },
      <NavigationProbe onNavigate={onNavigate} />,
    );
    const destinations = [
      ["Información general", "product-general"],
      ["Atributos", "product-attributes"],
      ["Fotografías", "product-photos"],
    ] as const;
    await user.type(screen.getByLabelText("Nombre del producto"), " nueva");
    for (const [label, id] of destinations) {
      const target = document.getElementById(id)!;
      const scrollIntoView = vi.fn();
      Object.defineProperty(target, "scrollIntoView", {
        configurable: true,
        value: scrollIntoView,
      });
      await user.click(
        screen.getByRole("button", { name: new RegExp(`^${label} \\(`) }),
      );
      expect(scrollIntoView).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "start",
      });
    }
    expect(screen.getByLabelText("Nombre del producto")).toHaveValue(
      "Mesa nueva",
    );
    expect(onCancel).not.toHaveBeenCalled();
    expect(onNavigate).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("dialog", { name: "Descartar cambios" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ir a Productos" }));
    expect(
      screen.getByRole("dialog", { name: "Descartar cambios" }),
    ).toBeInTheDocument();
  });

  it("uses immediate scrolling when reduced motion is preferred", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    renderForm();
    const scrollIntoView = vi.fn();
    Object.defineProperty(
      document.getElementById("product-photos"),
      "scrollIntoView",
      {
        configurable: true,
        value: scrollIntoView,
      },
    );
    await user.click(
      screen.getByRole("button", { name: "Fotografías (pendiente)" }),
    );
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "auto",
      block: "start",
    });
  });

  it("updates desktop and mobile status while scrolling down and back up", () => {
    renderForm();
    act(() => observer.emit([["product-general", true]]));
    expect(
      screen.getByRole("button", { name: "Información general (actual)" }),
    ).toHaveAttribute("aria-current", "step");
    act(() => observer.emit([["product-attributes", true]]));
    expect(
      screen.getByRole("button", { name: "Atributos (actual)" }),
    ).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("Paso 2 de 3")).toBeInTheDocument();
    act(() => observer.emit([["product-photos", true]]));
    expect(
      screen.getByRole("button", { name: "Fotografías (actual)" }),
    ).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("Paso 3 de 3")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "3",
    );
    act(() => observer.emit([["product-photos", false]]));
    expect(
      screen.getByRole("button", { name: "Atributos (actual)" }),
    ).toHaveAttribute("aria-current", "step");
    act(() => observer.emit([["product-attributes", false]]));
    expect(
      screen.getByRole("button", { name: "Información general (actual)" }),
    ).toHaveAttribute("aria-current", "step");
  });

  it("keeps the same stepper available in Create and Edit", () => {
    const create = renderForm();
    expect(
      screen.getAllByRole("button", { name: /Información general \(/ }),
    ).toHaveLength(1);
    create.unmount();
    renderForm({ initialProduct: savedProduct });
    expect(
      screen.getAllByRole("button", { name: /Información general \(/ }),
    ).toHaveLength(1);
    expect(
      screen.getAllByRole("button", { name: /Fotografías \(/ }),
    ).toHaveLength(1);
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
