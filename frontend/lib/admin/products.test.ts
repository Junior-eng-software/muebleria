import { beforeEach, describe, expect, it, vi } from "vitest";

import { deleteProductPhoto } from "./products";

const apiJson = vi.fn();
vi.mock("../api", () => ({
  apiJson: (...args: unknown[]) => apiJson(...args),
}));

describe("ProductPhoto client", () => {
  beforeEach(() => {
    apiJson.mockReset();
    apiJson.mockResolvedValue(undefined);
  });

  it("sends a CSRF-protected DELETE without body or Content-Type", async () => {
    await deleteProductPhoto("product-id", "photo-id");

    expect(apiJson).toHaveBeenCalledWith(
      "/api/admin/products/product-id/photos/photo-id",
      { method: "DELETE" },
      true,
    );
    const init = apiJson.mock.calls[0][1] as RequestInit;
    expect(init.body).toBeUndefined();
    expect(new Headers(init.headers).has("content-type")).toBe(false);
  });
});
