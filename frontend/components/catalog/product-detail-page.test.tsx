import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ProductAttributes, humanizeKey } from "./product-attributes";
import { ProductDetailError } from "./product-detail-error";
import {
  productDetailA,
  productDetailB,
  productDetailC,
} from "../../tests/product-detail-fixtures";
import { ProductDetailNotFound } from "./product-detail-not-found";
import { ProductDetailPage } from "./product-detail-page";
import { ProductDetailSkeleton } from "./product-detail-skeleton";
import { ProductGallery } from "./product-gallery";

// Mock next/link to render an anchor with href.
vi.mock("next/link", () => ({
  __esModule: true,
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

afterEach(cleanup);

// ────────────────────────────────────────────────────────
// 1. Name render
// ────────────────────────────────────────────────────────
describe("ProductDetailPage — name", () => {
  it("renders the product name as h1", () => {
    render(<ProductDetailPage product={productDetailA} />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("Mesa de comedor Raíces");
  });
});

// ────────────────────────────────────────────────────────
// 2. Description render
// ────────────────────────────────────────────────────────
describe("ProductDetailPage — description", () => {
  it("renders the full multi-line description", () => {
    render(<ProductDetailPage product={productDetailA} />);
    expect(
      screen.getByText(/Mesa artesanal de madera maciza/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Base de hierro forjado/)).toBeInTheDocument();
  });
});

// ────────────────────────────────────────────────────────
// 3. Dynamic attributes
// ────────────────────────────────────────────────────────
describe("ProductAttributes — dynamic rendering", () => {
  it("renders all attribute keys and values from the object", () => {
    render(<ProductAttributes attributes={productDetailA.attributes} />);
    expect(screen.getByText("Material")).toBeInTheDocument();
    expect(screen.getByText("Roble")).toBeInTheDocument();
    expect(screen.getByText("Ancho")).toBeInTheDocument();
    expect(screen.getByText("180")).toBeInTheDocument();
  });
});

// ────────────────────────────────────────────────────────
// 4. Boolean → Sí/No
// ────────────────────────────────────────────────────────
describe("ProductAttributes — boolean values", () => {
  it("renders false as No", () => {
    render(<ProductAttributes attributes={{ extensible: false }} />);
    expect(screen.getByText("No")).toBeInTheDocument();
    expect(screen.queryByText("false")).not.toBeInTheDocument();
  });

  it("renders true as Sí", () => {
    render(<ProductAttributes attributes={{ tapizada: true }} />);
    expect(screen.getByText("Sí")).toBeInTheDocument();
    expect(screen.queryByText("true")).not.toBeInTheDocument();
  });
});

// ────────────────────────────────────────────────────────
// 5. Thumbnail selection changes main image
// ────────────────────────────────────────────────────────
describe("ProductGallery — thumbnail interaction", () => {
  it("clicking a thumbnail changes the main image", () => {
    render(
      <ProductGallery
        photos={productDetailA.photos}
        productName={productDetailA.name}
      />,
    );
    const thumbs = screen.getAllByRole("button");
    // Initially first is selected
    expect(thumbs[0]).toHaveAttribute("aria-pressed", "true");
    expect(thumbs[1]).toHaveAttribute("aria-pressed", "false");

    // Click second thumbnail
    fireEvent.click(thumbs[1]);
    expect(thumbs[1]).toHaveAttribute("aria-pressed", "true");
    expect(thumbs[0]).toHaveAttribute("aria-pressed", "false");

    // Main image alt changes
    const mainImg = screen.getAllByRole("img")[0];
    expect(mainImg).toHaveAttribute("alt", "Mesa de comedor Raíces — Espaldar");
  });
});

// ────────────────────────────────────────────────────────
// 6. partLabel present
// ────────────────────────────────────────────────────────
describe("ProductGallery — partLabel visible", () => {
  it("displays partLabel when it exists", () => {
    render(
      <ProductGallery
        photos={productDetailA.photos}
        productName={productDetailA.name}
      />,
    );
    expect(screen.getByText("Vista frontal")).toBeInTheDocument();
  });
});

// ────────────────────────────────────────────────────────
// 7. partLabel absent — no artificial text
// ────────────────────────────────────────────────────────
describe("ProductGallery — partLabel absent", () => {
  it("does not show null, Sin etiqueta, or placeholders", () => {
    render(
      <ProductGallery
        photos={productDetailA.photos}
        productName={productDetailA.name}
      />,
    );
    // Switch to the photo without partLabel (index 2)
    const thumbs = screen.getAllByRole("button");
    fireEvent.click(thumbs[2]);

    expect(screen.queryByText("null")).not.toBeInTheDocument();
    expect(screen.queryByText("Sin etiqueta")).not.toBeInTheDocument();
    expect(screen.queryByText("-")).not.toBeInTheDocument();
  });
});

// ────────────────────────────────────────────────────────
// 8. Photo order preserved
// ────────────────────────────────────────────────────────
describe("ProductGallery — photo order", () => {
  it("preserves fixture sort order in thumbnails", () => {
    render(
      <ProductGallery
        photos={productDetailA.photos}
        productName={productDetailA.name}
      />,
    );
    const group = screen.getByRole("group", {
      name: "Miniaturas del producto",
    });
    const buttons = within(group).getAllByRole("button");
    expect(buttons).toHaveLength(4);
    // First thumbnail button label refers to first photo
    expect(buttons[0]).toHaveAttribute("aria-label", "Ver Vista frontal");
    expect(buttons[1]).toHaveAttribute("aria-label", "Ver Espaldar");
    expect(buttons[2]).toHaveAttribute("aria-label", "Ver foto 3");
    expect(buttons[3]).toHaveAttribute("aria-label", "Ver Detalle del acabado");
  });
});

// ────────────────────────────────────────────────────────
// 9. Product without photos
// ────────────────────────────────────────────────────────
describe("ProductDetailPage — no photos state", () => {
  it("shows a usable page with empty gallery placeholder", () => {
    render(<ProductDetailPage product={productDetailC} />);
    expect(
      screen.getByText("Este producto aún no tiene fotografías disponibles."),
    ).toBeInTheDocument();
    // Name, description, attributes, and CTA remain visible
    expect(
      screen.getByRole("heading", { level: 1, name: "Estante Horizonte" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Estante modular/)).toBeInTheDocument();
    expect(screen.getByText("Fresno")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Consultar por WhatsApp/ }),
    ).toBeInTheDocument();
  });
});

// ────────────────────────────────────────────────────────
// 10. CTA WhatsApp visible
// ────────────────────────────────────────────────────────
describe("ProductDetailPage — WhatsApp CTA visible", () => {
  it("renders the WhatsApp CTA button", () => {
    render(<ProductDetailPage product={productDetailA} />);
    expect(
      screen.getByRole("button", { name: /Consultar por WhatsApp/ }),
    ).toBeInTheDocument();
  });
});

// ────────────────────────────────────────────────────────
// 11. CTA does not contain wa.me
// ────────────────────────────────────────────────────────
describe("ProductDetailPage — CTA has no wa.me", () => {
  it("does not contain any wa.me link or href", () => {
    const { container } = render(
      <ProductDetailPage product={productDetailA} />,
    );
    const links = container.querySelectorAll("a");
    links.forEach((link) => {
      expect(link.getAttribute("href")).not.toContain("wa.me");
    });
    // The CTA is a button, not a link
    const ctaButton = screen.getByRole("button", {
      name: /Consultar por WhatsApp/,
    });
    expect(ctaButton.tagName).toBe("BUTTON");
  });
});

// ────────────────────────────────────────────────────────
// 12. CTA does not navigate
// ────────────────────────────────────────────────────────
describe("ProductDetailPage — CTA disabled", () => {
  it("CTA button is disabled", () => {
    render(<ProductDetailPage product={productDetailA} />);
    expect(
      screen.getByRole("button", { name: /Consultar por WhatsApp/ }),
    ).toBeDisabled();
  });
});

// ────────────────────────────────────────────────────────
// 13. No price
// ────────────────────────────────────────────────────────
describe("ProductDetailPage — no price", () => {
  it("does not display price anywhere", () => {
    const { container } = render(
      <ProductDetailPage product={productDetailA} />,
    );
    expect(container.textContent).not.toMatch(/\$\d/);
    expect(screen.queryByText(/precio/i)).not.toBeInTheDocument();
  });
});

// ────────────────────────────────────────────────────────
// 14. No stock
// ────────────────────────────────────────────────────────
describe("ProductDetailPage — no stock", () => {
  it("does not display stock or availability", () => {
    render(<ProductDetailPage product={productDetailA} />);
    expect(screen.queryByText(/stock/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/en stock/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/disponibilidad/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/unidades/i)).not.toBeInTheDocument();
  });
});

// ────────────────────────────────────────────────────────
// 15. Loading state
// ────────────────────────────────────────────────────────
describe("ProductDetailSkeleton", () => {
  it("renders a loading skeleton with aria-busy", () => {
    render(<ProductDetailSkeleton />);
    expect(screen.getByLabelText("Cargando producto")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });
});

// ────────────────────────────────────────────────────────
// 16. Error state
// ────────────────────────────────────────────────────────
describe("ProductDetailError", () => {
  it("renders error message and retry button", () => {
    const retry = vi.fn();
    render(<ProductDetailError onRetry={retry} />);
    expect(
      screen.getByText("No pudimos cargar este producto."),
    ).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Reintentar" });
    fireEvent.click(button);
    expect(retry).toHaveBeenCalledOnce();
  });
});

// ────────────────────────────────────────────────────────
// 17. Not-found state
// ────────────────────────────────────────────────────────
describe("ProductDetailNotFound", () => {
  it("renders not-found message and link to catalog", () => {
    render(<ProductDetailNotFound />);
    expect(screen.getByText("Producto no encontrado.")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Volver al catálogo" });
    expect(link).toHaveAttribute("href", "/catalogo");
  });
});

// ────────────────────────────────────────────────────────
// 18. Accessibility: thumbnails are real buttons
// ────────────────────────────────────────────────────────
describe("ProductGallery — accessibility", () => {
  it("thumbnails are real buttons with accessible names", () => {
    render(
      <ProductGallery
        photos={productDetailA.photos}
        productName={productDetailA.name}
      />,
    );
    const group = screen.getByRole("group", {
      name: "Miniaturas del producto",
    });
    const buttons = within(group).getAllByRole("button");
    buttons.forEach((button) => {
      expect(button.tagName).toBe("BUTTON");
      expect(button).toHaveAttribute("aria-label");
      expect(button.getAttribute("aria-label")).not.toBe("");
    });
  });

  it("main image has meaningful alt text", () => {
    render(
      <ProductGallery
        photos={productDetailA.photos}
        productName={productDetailA.name}
      />,
    );
    const mainImg = screen.getAllByRole("img")[0];
    expect(mainImg.getAttribute("alt")).toContain("Mesa de comedor Raíces");
  });
});

// ────────────────────────────────────────────────────────
// 19. Mobile-friendly structure
// ────────────────────────────────────────────────────────
describe("ProductDetailPage — responsive structure", () => {
  it("has lg:grid-cols-2 for the two-column desktop layout", () => {
    const { container } = render(
      <ProductDetailPage product={productDetailA} />,
    );
    const grid = container.querySelector(".lg\\:grid-cols-2");
    expect(grid).toBeInTheDocument();
  });
});

// ────────────────────────────────────────────────────────
// 20. No fetch/API
// ────────────────────────────────────────────────────────
describe("ProductDetailPage — no API calls", () => {
  it("does not call fetch or any API", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(<ProductDetailPage product={productDetailA} />);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

// ────────────────────────────────────────────────────────
// Bonus: humanizeKey
// ────────────────────────────────────────────────────────
describe("humanizeKey", () => {
  it("capitalizes and replaces underscores and hyphens", () => {
    expect(humanizeKey("material")).toBe("Material");
    expect(humanizeKey("material_principal")).toBe("Material principal");
    expect(humanizeKey("color-base")).toBe("Color base");
  });
});

// ────────────────────────────────────────────────────────
// Breadcrumb
// ────────────────────────────────────────────────────────
describe("ProductDetailPage — breadcrumb", () => {
  it("renders breadcrumb with link to catalog", () => {
    render(<ProductDetailPage product={productDetailA} />);
    const nav = screen.getByLabelText("Migas de pan");
    expect(nav).toBeInTheDocument();
    const link = within(nav).getByRole("link", { name: "Catálogo" });
    expect(link).toHaveAttribute("href", "/catalogo");
  });
});
