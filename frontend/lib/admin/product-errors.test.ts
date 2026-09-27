import { describe, expect, it } from "vitest";
import { ApiError } from "../api";
import { productRequestMessage } from "./product-errors";

describe("Product request feedback", () => {
  it("makes a reserved slug conflict actionable without showing backend details", () => {
    const message = productRequestMessage(
      new ApiError(409, undefined, {
        error: "A product with slug 'mesa' already exists.",
      }),
    );
    expect(message).toMatch(/slug ya está en uso/);
    expect(message).not.toContain("A product with slug");
  });

  it("distinguishes session, permission, missing resource and unavailable service", () => {
    expect(productRequestMessage(new ApiError(401))).toMatch(/sesión expiró/);
    expect(productRequestMessage(new ApiError(403))).toMatch(/permiso/);
    expect(productRequestMessage(new ApiError(404))).toMatch(/ya no existe/);
    expect(productRequestMessage(new ApiError(503))).toMatch(
      /no está disponible/,
    );
  });
});
