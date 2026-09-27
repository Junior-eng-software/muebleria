import { afterEach, describe, expect, it, vi } from "vitest";
import { uploadToCloudinary } from "./upload-product-photo";
import type { UploadSignatureResponse } from "./products";

const authorization: UploadSignatureResponse = {
  cloudName: "demo",
  apiKey: "api-key",
  timestamp: 123,
  publicId: "muebleria/products/one/asset",
  overwrite: "false",
  signature: "signed-value",
  uploadUrl: "https://api.cloudinary.com/v1_1/demo/image/upload",
};

afterEach(() => vi.unstubAllGlobals());

describe("browser to Cloudinary multipart", () => {
  it("sends exactly the signed fields and maps registration metadata", async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      expect(init.credentials).toBe("omit");
      expect(init.redirect).toBe("error");
      const form = init.body as FormData;
      expect([...form.keys()]).toEqual([
        "file",
        "api_key",
        "timestamp",
        "public_id",
        "overwrite",
        "signature",
      ]);
      expect(form.get("api_key")).toBe(authorization.apiKey);
      expect(form.get("timestamp")).toBe("123");
      expect(form.get("public_id")).toBe(authorization.publicId);
      expect(form.get("overwrite")).toBe("false");
      expect(form.get("signature")).toBe(authorization.signature);
      return {
        ok: true,
        json: async () => ({
          public_id: authorization.publicId,
          secure_url: "https://res.cloudinary.com/demo/image/upload/a.png",
          version: 4,
          signature: "response-signature",
        }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["png"], "a.png", { type: "image/png" });
    expect(await uploadToCloudinary(file, authorization, "Frontal", 2)).toEqual(
      {
        publicId: authorization.publicId,
        secureUrl: "https://res.cloudinary.com/demo/image/upload/a.png",
        version: 4,
        signature: "response-signature",
        partLabel: "Frontal",
        sortOrder: 2,
      },
    );
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("rejects unexpected destination and mismatched asset metadata", async () => {
    await expect(
      uploadToCloudinary(
        new File([], "a.png"),
        {
          ...authorization,
          uploadUrl: "https://example.com/upload",
        },
        null,
        0,
      ),
    ).rejects.toThrow(/destino/);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          public_id: "wrong",
          secure_url: "https://res.cloudinary.com/demo/a.png",
          version: 1,
          signature: "response",
        }),
      })),
    );
    await expect(
      uploadToCloudinary(new File([], "a.png"), authorization, null, 0),
    ).rejects.toThrow(/metadatos/);
  });
});
