import { render, screen, cleanup, fireEvent, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  ProductPhotosSection,
  validateProductPhotoFile,
} from "./product-photos-section";
import { ProductPhotoData } from "./product-photo-card";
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

// Mock URL.createObjectURL / revokeObjectURL
const revokedUrls: string[] = [];
const originalCreateObjectURL = globalThis.URL.createObjectURL;
const originalRevokeObjectURL = globalThis.URL.revokeObjectURL;

beforeEach(() => {
  revokedUrls.length = 0;
  globalThis.URL.createObjectURL = vi.fn(
    () => "blob:mock-url-" + Math.random(),
  );
  globalThis.URL.revokeObjectURL = vi.fn((url: string) => {
    revokedUrls.push(url);
  });
});

const renderWithToast = (ui: React.ReactElement) => {
  return render(<ToastProvider>{ui}</ToastProvider>);
};

describe("validateProductPhotoFile", () => {
  it("accepts valid formats and sizes", () => {
    const jpeg = new File([""], "test.jpg", { type: "image/jpeg" });
    expect(validateProductPhotoFile(jpeg)).toEqual({ valid: true });

    const png = new File([""], "test.png", { type: "image/png" });
    expect(validateProductPhotoFile(png)).toEqual({ valid: true });

    const webp = new File([""], "test.webp", { type: "image/webp" });
    expect(validateProductPhotoFile(webp)).toEqual({ valid: true });
  });

  it("rejects invalid formats", () => {
    const gif = new File([""], "test.gif", { type: "image/gif" });
    expect(validateProductPhotoFile(gif)).toEqual({
      valid: false,
      reason: "unsupported-type",
    });

    const svg = new File([""], "test.svg", { type: "image/svg+xml" });
    expect(validateProductPhotoFile(svg)).toEqual({
      valid: false,
      reason: "unsupported-type",
    });

    const unknown = new File([""], "test.unknown", { type: "" });
    expect(validateProductPhotoFile(unknown)).toEqual({
      valid: false,
      reason: "unsupported-type",
    });
  });

  it("validates size limit of 10 MiB", () => {
    const exactSize = 10 * 1024 * 1024;
    const exactFile = new File([""], "test.jpg", { type: "image/jpeg" });
    Object.defineProperty(exactFile, "size", { value: exactSize });
    expect(validateProductPhotoFile(exactFile)).toEqual({ valid: true });

    const oversized = new File([""], "test.jpg", { type: "image/jpeg" });
    Object.defineProperty(oversized, "size", { value: exactSize + 1 });
    expect(validateProductPhotoFile(oversized)).toEqual({
      valid: false,
      reason: "too-large",
    });
  });
});

describe("ProductPhotosSection — ObjectURL lifecycle", () => {
  it("revokes ObjectURL when a photo is removed", async () => {
    const user = userEvent.setup();
    const photos: ProductPhotoData[] = [
      { id: "p1", secureUrl: "blob:test-url-1", sortOrder: 0, state: "ready" },
    ];

    renderWithToast(<ProductPhotosSection initialPhotos={photos} />);

    const removeBtn = screen.getByLabelText("Eliminar fotografía");
    await user.click(removeBtn);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(
      screen.getAllByRole("button", { name: "Eliminar fotografía" })[1],
    );

    expect(revokedUrls).toContain("blob:test-url-1");
  });

  it("does not revoke non-blob URLs when removing", async () => {
    const user = userEvent.setup();
    const photos: ProductPhotoData[] = [
      {
        id: "p1",
        secureUrl: "https://example.com/photo.jpg",
        sortOrder: 0,
        state: "ready",
      },
    ];

    renderWithToast(<ProductPhotosSection initialPhotos={photos} />);

    const removeBtn = screen.getByLabelText("Eliminar fotografía");
    await user.click(removeBtn);
    await user.click(
      screen.getAllByRole("button", { name: "Eliminar fotografía" })[1],
    );

    expect(revokedUrls).not.toContain("https://example.com/photo.jpg");
  });

  it("revokes remaining local ObjectURLs on unmount", () => {
    const photos: ProductPhotoData[] = [
      {
        id: "p1",
        secureUrl: "blob:mount-test-1",
        sortOrder: 0,
        state: "ready",
      },
    ];

    const { unmount } = renderWithToast(<ProductPhotosSection initialPhotos={photos} />);
    unmount();

    expect(revokedUrls).toContain("blob:mount-test-1");
  });
});

describe("ProductPhotosSection — File Validations and Limits", () => {
  it("rejects invalid files without creating ObjectURL and preserves existing", async () => {
    vi.useFakeTimers();
    const initialPhotos: ProductPhotoData[] = [
      { id: "p1", secureUrl: "blob:p1", sortOrder: 0, state: "ready" },
    ];
    renderWithToast(<ProductPhotosSection initialPhotos={initialPhotos} />);

    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const gif = new File(["dummy"], "test.gif", { type: "image/gif" });
    const large = new File(["dummy"], "test.jpg", { type: "image/jpeg" });
    Object.defineProperty(large, "size", { value: 10 * 1024 * 1024 + 1 });

    fireEvent.change(input, { target: { files: [gif, large] } });

    expect(globalThis.URL.createObjectURL).not.toHaveBeenCalled();
    expect(screen.getByText("1 / 8")).toBeInTheDocument();

    expect(screen.getByText(/Formato no permitido/i)).toBeVisible();
    expect(screen.getByText(/La imagen supera el máximo de 10 MiB/i)).toBeVisible();

    act(() => {
      vi.advanceTimersByTime(5500);
    });

    expect(screen.queryByText(/Formato no permitido/i)).not.toBeInTheDocument();

    vi.useRealTimers();
  });

  it("stops at 8 photos and shows limit toast", () => {
    const photos: ProductPhotoData[] = Array.from({ length: 7 }).map(
      (_, i) => ({
        id: `p${i}`,
        secureUrl: `blob:p${i}`,
        sortOrder: i,
        state: "ready",
      }),
    );

    renderWithToast(<ProductPhotosSection initialPhotos={photos} />);

    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    const file1 = new File([""], "file1.jpg", { type: "image/jpeg" });
    const file2 = new File([""], "file2.jpg", { type: "image/jpeg" });

    fireEvent.change(input, { target: { files: [file1, file2] } });

    expect(screen.getByText("8 / 8")).toBeInTheDocument();
    expect(globalThis.URL.createObjectURL).toHaveBeenCalledTimes(1);

    expect(screen.getByText(/Has alcanzado el máximo de 8/i)).toBeVisible();
  });

  it("handles mixed selection correctly", async () => {
    renderWithToast(<ProductPhotosSection />);

    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const fileValid = new File([""], "valid.jpg", { type: "image/jpeg" });
    const fileInvalid = new File([""], "invalid.svg", {
      type: "image/svg+xml",
    });

    fireEvent.change(input, { target: { files: [fileValid, fileInvalid] } });

    expect(screen.getByText("1 / 8")).toBeInTheDocument();
    expect(globalThis.URL.createObjectURL).toHaveBeenCalledTimes(1);

    expect(screen.getByText(/Formato no permitido/i)).toBeVisible();
  });
});

describe("ProductPhotosSection — uploading state disables controls", () => {
  it("disables reorder buttons during uploading", () => {
    const photos: ProductPhotoData[] = [
      { id: "p1", secureUrl: "blob:test", sortOrder: 0, state: "uploading" },
      { id: "p2", secureUrl: "blob:test2", sortOrder: 1, state: "ready" },
    ];

    renderWithToast(<ProductPhotosSection initialPhotos={photos} />);

    // The first photo's move buttons should be disabled (uploading + isFirst for left)
    const moveButtons = screen.getAllByLabelText(/Mover/);
    // First photo's left move: disabled (isFirst + uploading)
    expect(moveButtons[0]).toBeDisabled();
    // First photo's right move: disabled (uploading)
    expect(moveButtons[1]).toBeDisabled();
  });
});


describe("ProductPhotoCard IHC Requirements", () => {
  it("shows check status but is not a button and click does not open dialog", async () => {
    const user = userEvent.setup();
    const photos: ProductPhotoData[] = [{ id: "p1", secureUrl: "blob:p1", sortOrder: 0, state: "success" }];
    renderWithToast(<ProductPhotosSection initialPhotos={photos} />);

    const check = screen.getByLabelText("Imagen lista");
    expect(check.tagName).not.toBe("BUTTON");

    await user.click(check);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("delete button is focusable and its click opens dialog", async () => {
    const user = userEvent.setup();
    const photos: ProductPhotoData[] = [{ id: "p1", secureUrl: "blob:p1", sortOrder: 0, state: "ready" }];
    renderWithToast(<ProductPhotosSection initialPhotos={photos} />);

    const btn = screen.getByLabelText("Eliminar fotografía");
    btn.focus();
    expect(btn).toHaveFocus();

    await user.click(btn);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Eliminar fotografía")).toBeInTheDocument();
  });

  it("uploading state does not show check and actions are disabled", () => {
    const photos: ProductPhotoData[] = [{ id: "p1", secureUrl: "blob:p1", sortOrder: 0, state: "uploading" }];
    renderWithToast(<ProductPhotosSection initialPhotos={photos} />);

    expect(screen.queryByLabelText("Imagen lista")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Eliminar fotografía")).not.toBeInTheDocument();

    const input = screen.getByPlaceholderText(/Ej\. Frontal/i);
    expect(input).toBeDisabled();
  });

  it("error state does not show check but delete button remains", () => {
    const photos: ProductPhotoData[] = [{ id: "p1", secureUrl: "blob:p1", sortOrder: 0, state: "error", errorMessage: "Fallo simulado" }];
    renderWithToast(<ProductPhotosSection initialPhotos={photos} />);

    expect(screen.queryByLabelText("Imagen lista")).not.toBeInTheDocument();
    expect(screen.getByText("Fallo simulado")).toBeInTheDocument();
    expect(screen.getByLabelText("Eliminar fotografía")).toBeInTheDocument();
  });
});
