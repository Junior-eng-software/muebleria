import { createRef } from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ProductPhotosSection,
  type ProductPhotosHandle,
  validateProductPhotoFile,
} from "./product-photos-section";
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

const getUploadSignature = vi.fn();
const registerProductPhoto = vi.fn();
const deleteProductPhoto = vi.fn();
const uploadToCloudinary = vi.fn();
vi.mock("../../../lib/admin/products", () => ({
  getUploadSignature: (...args: unknown[]) => getUploadSignature(...args),
  registerProductPhoto: (...args: unknown[]) => registerProductPhoto(...args),
  deleteProductPhoto: (...args: unknown[]) => deleteProductPhoto(...args),
}));
vi.mock("../../../lib/admin/upload-product-photo", () => ({
  uploadToCloudinary: (...args: unknown[]) => uploadToCloudinary(...args),
}));

const productId = "11111111-1111-4111-8111-111111111111";
const metadata = {
  publicId: "muebleria/products/one/asset",
  secureUrl: "https://res.cloudinary.com/demo/image/upload/asset.png",
  version: 1,
  signature: "response-signature",
  partLabel: null,
  sortOrder: 0,
};
const persisted = {
  id: "22222222-2222-4222-8222-222222222222",
  secureUrl: metadata.secureUrl,
  partLabel: "Frontal",
  sortOrder: 0,
  state: "ready" as const,
  persisted: true,
};

function renderPhotos(
  props: Partial<React.ComponentProps<typeof ProductPhotosSection>> = {},
) {
  const ref = createRef<ProductPhotosHandle>();
  const view = render(
    <ToastProvider>
      <ProductPhotosSection ref={ref} productId={productId} {...props} />
    </ToastProvider>,
  );
  return { ref, ...view };
}

describe("ProductPhotosSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    globalThis.URL.createObjectURL = vi.fn(() => "blob:photo-preview");
    globalThis.URL.revokeObjectURL = vi.fn();
    getUploadSignature.mockResolvedValue({
      uploadUrl: "https://api.cloudinary.com/v1_1/demo/image/upload",
    });
    uploadToCloudinary.mockResolvedValue(metadata);
    registerProductPhoto.mockResolvedValue({
      id: persisted.id,
      secureUrl: metadata.secureUrl,
      partLabel: null,
      sortOrder: 0,
    });
    deleteProductPhoto.mockResolvedValue(undefined);
  });

  it("validates MIME and 10 MiB, and rejects invalid files before signing", () => {
    expect(
      validateProductPhotoFile(new File(["x"], "x.gif", { type: "image/gif" })),
    ).toEqual({ valid: false, reason: "unsupported-type" });
    const large = new File(["x"], "x.png", { type: "image/png" });
    Object.defineProperty(large, "size", { value: 10 * 1024 * 1024 + 1 });
    expect(validateProductPhotoFile(large)).toEqual({
      valid: false,
      reason: "too-large",
    });
    renderPhotos();
    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { files: [large] } });
    expect(getUploadSignature).not.toHaveBeenCalled();
    expect(globalThis.URL.createObjectURL).not.toHaveBeenCalled();
  });

  it("enforces eight active/pending photos before creating a preview", () => {
    renderPhotos({
      initialPhotos: Array.from({ length: 8 }, (_, i) => ({
        ...persisted,
        id: String(i),
        sortOrder: i,
      })),
    });
    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["x"], "x.png", { type: "image/png" })] },
    });
    expect(globalThis.URL.createObjectURL).not.toHaveBeenCalled();
    expect(getUploadSignature).not.toHaveBeenCalled();
  });

  it("signs, uploads, and registers one pending photo without passing File to BFF", async () => {
    const { ref } = renderPhotos();
    const file = new File(["png"], "photo.png", { type: "image/png" });
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [file] },
    });
    const partInput = screen.getByRole("textbox", { name: "Parte (opcional)" });
    expect(partInput).toBeEnabled();
    expect(partInput).not.toHaveAttribute("readonly");
    fireEvent.change(partInput, { target: { value: "Frontal" } });
    expect(partInput).toHaveValue("Frontal");
    expect(screen.getByRole("button", { name: "Mover a la derecha / mayor orden" })).toBeInTheDocument();
    expect(ref.current?.hasPending()).toBe(true);
    await act(async () => {
      expect(await ref.current?.uploadPending(productId)).toEqual({
        total: 1,
        failed: 0,
      });
    });
    expect(getUploadSignature).toHaveBeenCalledWith(productId, {
      contentType: "image/png",
      sizeBytes: 3,
      fileName: "photo.png",
    });
    expect(uploadToCloudinary).toHaveBeenCalledWith(
      file,
      expect.any(Object),
      "Frontal",
      0,
    );
    expect(registerProductPhoto).toHaveBeenCalledWith(productId, metadata);
    expect(ref.current?.hasPending()).toBe(false);
    expect(globalThis.URL.revokeObjectURL).toHaveBeenCalledWith(
      "blob:photo-preview",
    );
  });

  it("keeps uploaded metadata and retries registration without another upload", async () => {
    const user = userEvent.setup();
    registerProductPhoto.mockRejectedValueOnce(
      new Error("Registro no disponible."),
    );
    const { ref } = renderPhotos();
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: {
        files: [new File(["png"], "photo.png", { type: "image/png" })],
      },
    });
    await act(async () => {
      expect(await ref.current?.uploadPending(productId)).toEqual({
        total: 1,
        failed: 1,
      });
    });
    expect(
      await screen.findByRole("button", { name: "Reintentar" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(registerProductPhoto).toHaveBeenCalledTimes(2));
    expect(uploadToCloudinary).toHaveBeenCalledOnce();
    expect(getUploadSignature).toHaveBeenCalledOnce();
  });

  it("never registers when Cloudinary upload fails, and never starts two uploads for one photo", async () => {
    let release: (reason?: unknown) => void = () => {};
    uploadToCloudinary.mockReturnValue(
      new Promise((_resolve, reject) => {
        release = reject;
      }),
    );
    const { ref } = renderPhotos();
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: {
        files: [new File(["png"], "photo.png", { type: "image/png" })],
      },
    });
    let first: Promise<unknown> | undefined;
    await act(async () => {
      first = ref.current?.uploadPending(productId);
      await Promise.resolve();
    });
    expect(screen.getByRole("textbox", { name: "Parte (opcional)" })).toBeDisabled();
    await act(async () => {
      await ref.current?.uploadPending(productId);
    });
    expect(uploadToCloudinary).toHaveBeenCalledOnce();
    release(new Error("Upload falló."));
    await act(async () => {
      await first;
    });
    expect(screen.getByRole("textbox", { name: "Parte (opcional)" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
    expect(registerProductPhoto).not.toHaveBeenCalled();
  });

  it("soft-deletes persisted photo by BFF and never revokes HTTPS URL", async () => {
    const user = userEvent.setup();
    renderPhotos({ initialPhotos: [persisted] });
    expect(screen.queryByRole("textbox", { name: "Parte (opcional)" })).not.toBeInTheDocument();
    expect(screen.getByText("Parte")).toBeInTheDocument();
    expect(screen.getByText("Frontal")).toBeInTheDocument();
    expect(screen.getByText("Orden: 0")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Mover a la/ })).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Eliminar fotografía" }),
    );
    expect(deleteProductPhoto).not.toHaveBeenCalled();
    await user.click(
      screen.getAllByRole("button", { name: "Eliminar fotografía" })[1],
    );
    await waitFor(() =>
      expect(deleteProductPhoto).toHaveBeenCalledWith(productId, persisted.id),
    );
    expect(
      screen.getByText("Aún no se han añadido fotografías."),
    ).toBeInTheDocument();
    expect(globalThis.URL.revokeObjectURL).not.toHaveBeenCalledWith(
      metadata.secureUrl,
    );
  });

  it("shows an unspecified part as read-only information for a persisted photo", () => {
    renderPhotos({ initialPhotos: [{ ...persisted, partLabel: null, sortOrder: 2 }] });
    expect(screen.getByText("Parte")).toBeInTheDocument();
    expect(screen.getByText("Sin especificar")).toBeInTheDocument();
    expect(screen.getByText("Orden: 2")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Parte (opcional)" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Eliminar fotografía" })).toBeInTheDocument();
  });

  it("revokes pending preview on remove and unmount", async () => {
    const user = userEvent.setup();
    const { unmount } = renderPhotos();
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: {
        files: [new File(["png"], "photo.png", { type: "image/png" })],
      },
    });
    await user.click(
      screen.getByRole("button", { name: "Eliminar fotografía" }),
    );
    await user.click(
      screen.getAllByRole("button", { name: "Eliminar fotografía" })[1],
    );
    expect(globalThis.URL.revokeObjectURL).toHaveBeenCalledWith(
      "blob:photo-preview",
    );
    unmount();
    expect(globalThis.URL.revokeObjectURL).toHaveBeenCalledTimes(1);
  });
});
