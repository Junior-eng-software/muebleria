import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProductPhotosSection } from "./product-photos-section";
import { ProductPhotoData } from "./product-photo-card";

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

describe("ProductPhotosSection — ObjectURL lifecycle", () => {
  it("revokes ObjectURL when a photo is removed", async () => {
    const user = userEvent.setup();
    const photos: ProductPhotoData[] = [
      { id: "p1", secureUrl: "blob:test-url-1", sortOrder: 0, state: "ready" },
    ];

    render(<ProductPhotosSection initialPhotos={photos} />);

    // Click remove
    const removeBtn = screen.getByLabelText("Eliminar foto");
    await user.click(removeBtn);

    // Confirm deletion in dialog
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Eliminar fotografía" }),
    );

    // ObjectURL should have been revoked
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

    render(<ProductPhotosSection initialPhotos={photos} />);

    const removeBtn = screen.getByLabelText("Eliminar foto");
    await user.click(removeBtn);
    await user.click(
      screen.getByRole("button", { name: "Eliminar fotografía" }),
    );

    // Should NOT revoke a non-blob URL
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
      {
        id: "p2",
        secureUrl: "blob:mount-test-2",
        sortOrder: 1,
        state: "ready",
      },
      {
        id: "p3",
        secureUrl: "https://not-blob.jpg",
        sortOrder: 2,
        state: "ready",
      },
    ];

    const { unmount } = render(<ProductPhotosSection initialPhotos={photos} />);
    unmount();

    // blob URLs should be revoked, https should not
    expect(revokedUrls).toContain("blob:mount-test-1");
    expect(revokedUrls).toContain("blob:mount-test-2");
    expect(revokedUrls).not.toContain("https://not-blob.jpg");
  });
});

describe("ProductPhotosSection — uploading state disables controls", () => {
  it("disables reorder buttons during uploading", () => {
    const photos: ProductPhotoData[] = [
      { id: "p1", secureUrl: "blob:test", sortOrder: 0, state: "uploading" },
      { id: "p2", secureUrl: "blob:test2", sortOrder: 1, state: "ready" },
    ];

    render(<ProductPhotosSection initialPhotos={photos} />);

    // The first photo's move buttons should be disabled (uploading + isFirst for left)
    const moveButtons = screen.getAllByLabelText(/Mover/);
    // First photo's left move: disabled (isFirst + uploading)
    expect(moveButtons[0]).toBeDisabled();
    // First photo's right move: disabled (uploading)
    expect(moveButtons[1]).toBeDisabled();
  });
});
