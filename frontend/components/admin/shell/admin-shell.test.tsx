import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, ReactNode } from "react";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { AdminShell } from "./admin-shell";
import {
  AdminNavigationGuardProvider,
  useRegisterAdminLeaveGuard,
} from "./admin-navigation-guard";

const { pathnameMock, pushMock, replaceMock, signOutMock } = vi.hoisted(() => ({
  pathnameMock: vi.fn(),
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
  signOutMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameMock(),
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
}));
vi.mock("../../auth/session-provider", () => ({
  useAuth: () => ({ signOut: signOutMock }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, onClick, ...props }: ComponentProps<"a">) => (
    <a
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && href) pushMock(href);
        event.preventDefault();
      }}
    >
      {children}
    </a>
  ),
}));

const originalShowModal = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  "showModal",
);
const originalClose = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  "close",
);

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = true;
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = false;
    },
  });
});

afterAll(() => {
  if (originalShowModal) {
    Object.defineProperty(
      HTMLDialogElement.prototype,
      "showModal",
      originalShowModal,
    );
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  }
  if (originalClose) {
    Object.defineProperty(HTMLDialogElement.prototype, "close", originalClose);
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
  }
});

function DirtyPage({ dirty = true }: { dirty?: boolean }) {
  useRegisterAdminLeaveGuard(dirty);
  return <input aria-label="Edición pendiente" defaultValue="Valor editado" />;
}

function renderShell(
  pathname = "/admin",
  children: ReactNode = (
    <div data-testid="page-content">Contenido de página</div>
  ),
) {
  pathnameMock.mockReturnValue(pathname);
  return render(
    <AdminNavigationGuardProvider>
      <AdminShell>{children}</AdminShell>
    </AdminNavigationGuardProvider>,
  );
}

function desktopNavigation() {
  return screen.getByRole("navigation", { name: "Navegación principal" });
}

function breadcrumbNavigation() {
  return screen.getByRole("navigation", {
    name: "Navegación secundaria (breadcrumbs)",
  });
}

describe("AdminShell route integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    signOutMock.mockResolvedValue(undefined);
  });

  it.each([
    ["/admin", "Panel"],
    ["/admin/categories", "Categorías"],
    ["/admin/categories/category-id", "Categorías"],
    ["/admin/products", "Productos"],
    ["/admin/products/new", "Productos"],
    ["/admin/products/product-id", "Productos"],
    ["/admin/products/product-id/photos", "Productos"],
  ])("marks only the correct module active at %s", (pathname, activeLabel) => {
    renderShell(pathname);
    const navigation = desktopNavigation();
    for (const label of ["Panel", "Categorías", "Productos"]) {
      const link = within(navigation).getByRole("link", { name: label });
      if (label === activeLabel) {
        expect(link).toHaveAttribute("aria-current", "page");
      } else {
        expect(link).not.toHaveAttribute("aria-current");
      }
    }
  });

  it.each([
    ["/admin", ["Panel"]],
    ["/admin/categories", ["Panel", "Categorías"]],
    ["/admin/products", ["Panel", "Productos"]],
    ["/admin/products/new", ["Panel", "Productos", "Nuevo producto"]],
    [
      "/admin/products/6b6dddf8-cc8e-4b4a-8898-919b9e4d6ad5",
      ["Panel", "Productos", "Editar producto"],
    ],
    ["/admin/categories/new", ["Panel", "Categorías", "Nueva categoría"]],
    [
      "/admin/categories/private-id",
      ["Panel", "Categorías", "Editar categoría"],
    ],
  ])("renders readable breadcrumbs at %s", (pathname, labels) => {
    renderShell(pathname);
    const navigation = breadcrumbNavigation();
    const items = within(navigation).getAllByRole("listitem");
    expect(
      items.map(
        (item) => item.querySelector("a, [aria-current='page']")?.textContent,
      ),
    ).toEqual(labels);
    expect(items.at(-1)?.querySelector("a")).toBeNull();
    expect(
      items.at(-1)?.querySelector("[aria-current='page']"),
    ).toHaveTextContent(labels.at(-1)!);
    if (labels.length > 1) {
      expect(
        within(navigation).getByRole("link", { name: "Panel" }),
      ).toHaveAttribute("href", "/admin");
    }
    if (labels.length > 2) {
      const section = labels[1];
      expect(
        within(navigation).getByRole("link", { name: section }),
      ).toHaveAttribute(
        "href",
        section === "Productos" ? "/admin/products" : "/admin/categories",
      );
    }
    expect(navigation.textContent).not.toContain("6b6dddf8");
    expect(navigation.textContent).not.toContain("private-id");
  });

  it("uses a safe breadcrumb for an unknown admin route", () => {
    renderShell("/admin/future/private-identifier");
    expect(breadcrumbNavigation()).toHaveTextContent(
      /Panel.*Página no disponible/,
    );
    expect(breadcrumbNavigation()).not.toHaveTextContent("private-identifier");
  });

  it("opens the mobile drawer and moves focus to its close control", async () => {
    const user = userEvent.setup();
    renderShell();
    const opener = screen.getByRole("button", { name: "Abrir menú" });
    expect(opener).toHaveAttribute("aria-expanded", "false");
    await user.click(opener);

    const dialog = screen.getByRole("dialog", { name: "Menú principal móvil" });
    expect(dialog).toHaveAttribute("id", opener.getAttribute("aria-controls"));
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(opener).toHaveAttribute("aria-expanded", "true");
    expect(dialog).toHaveProperty("open", true);
    expect(
      within(dialog).getByRole("button", { name: "Cerrar menú" }),
    ).toHaveFocus();
  });

  it("closes with Escape and restores focus to the opener", async () => {
    const user = userEvent.setup();
    renderShell();
    const opener = screen.getByRole("button", { name: "Abrir menú" });
    await user.click(opener);
    await user.keyboard("{Escape}");

    expect(opener).toHaveAttribute("aria-expanded", "false");
    expect(opener).toHaveFocus();
    expect(document.getElementById("mobile-menu")).toHaveProperty(
      "open",
      false,
    );
  });

  it("closes via the overlay and the explicit close button", async () => {
    const user = userEvent.setup();
    renderShell();
    const opener = screen.getByRole("button", { name: "Abrir menú" });
    await user.click(opener);
    fireEvent.click(
      screen.getByRole("dialog", { name: "Menú principal móvil" }),
    );
    expect(opener).toHaveFocus();

    await user.click(opener);
    await user.click(screen.getByRole("button", { name: "Cerrar menú" }));
    expect(opener).toHaveFocus();
  });

  it("closes the drawer when navigating with a Next Link", async () => {
    const user = userEvent.setup();
    renderShell();
    const opener = screen.getByRole("button", { name: "Abrir menú" });
    await user.click(opener);
    const mobileNavigation = screen.getByRole("navigation", {
      name: "Navegación móvil",
    });
    const products = within(mobileNavigation).getByRole("link", {
      name: "Productos",
    });
    expect(products).toHaveAttribute("href", "/admin/products");
    await user.click(products);

    expect(opener).toHaveAttribute("aria-expanded", "false");
    expect(opener).toHaveFocus();
    expect(document.getElementById("mobile-menu")).toHaveProperty(
      "open",
      false,
    );
  });

  it("closes the drawer if the pathname changes while it is open", async () => {
    const user = userEvent.setup();
    const page = renderShell();
    const opener = screen.getByRole("button", { name: "Abrir menú" });
    await user.click(opener);
    pathnameMock.mockReturnValue("/admin/categories/new");
    page.rerender(
      <AdminNavigationGuardProvider>
        <AdminShell>
          <div data-testid="page-content">Contenido de página</div>
        </AdminShell>
      </AdminNavigationGuardProvider>,
    );
    await waitFor(() =>
      expect(opener).toHaveAttribute("aria-expanded", "false"),
    );
    expect(opener).toHaveFocus();
  });

  it("closes the modal drawer when resizing to desktop", async () => {
    const user = userEvent.setup();
    renderShell();
    const opener = screen.getByRole("button", { name: "Abrir menú" });
    await user.click(opener);
    fireEvent.resize(window);
    expect(opener).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("mobile-menu")).toHaveProperty(
      "open",
      false,
    );
  });

  it("keeps logout in desktop and mobile navigation", async () => {
    const user = userEvent.setup();
    renderShell();
    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
    expect(signOutMock).toHaveBeenCalledOnce();
    expect(replaceMock).toHaveBeenCalledWith("/admin/login");

    await user.click(screen.getByRole("button", { name: "Abrir menú" }));
    await user.click(
      within(
        screen.getByRole("dialog", { name: "Menú principal móvil" }),
      ).getByRole("button", { name: "Cerrar sesión" }),
    );
    expect(signOutMock).toHaveBeenCalledTimes(2);
    expect(replaceMock).toHaveBeenCalledTimes(2);
  });

  it("preserves the injected page content", () => {
    renderShell("/admin/products");
    expect(screen.getByTestId("page-content")).toHaveTextContent(
      "Contenido de página",
    );
  });

  it.each([
    ["Panel", "/admin"],
    ["Categorías", "/admin/categories"],
    ["Productos", "/admin/products"],
  ])(
    "blocks dirty sidebar navigation to %s until confirmed",
    async (label, href) => {
      const user = userEvent.setup();
      renderShell("/admin/products/product-id", <DirtyPage />);
      await user.click(
        within(desktopNavigation()).getByRole("link", { name: label }),
      );
      expect(
        screen.getByRole("dialog", { name: "Descartar cambios" }),
      ).toBeInTheDocument();
      expect(pushMock).not.toHaveBeenCalled();
      await user.click(
        screen.getByRole("button", { name: "Descartar cambios" }),
      );
      expect(pushMock).toHaveBeenCalledOnce();
      expect(pushMock).toHaveBeenCalledWith(href);
    },
  );

  it("protects breadcrumbs and retains the first pending destination", async () => {
    const user = userEvent.setup();
    renderShell("/admin/products/product-id", <DirtyPage />);
    await user.click(
      within(breadcrumbNavigation()).getByRole("link", { name: "Productos" }),
    );
    expect(pushMock).not.toHaveBeenCalled();
    fireEvent.click(
      within(desktopNavigation()).getByRole("link", { name: "Panel" }),
    );
    await user.click(screen.getByRole("button", { name: "Descartar cambios" }));
    expect(pushMock).toHaveBeenCalledOnce();
    expect(pushMock).toHaveBeenCalledWith("/admin/products");
  });

  it("keeps edits and restores focus to the initiating link", async () => {
    const user = userEvent.setup();
    renderShell("/admin/products/product-id", <DirtyPage />);
    const categories = within(desktopNavigation()).getByRole("link", {
      name: "Categorías",
    });
    await user.click(categories);
    await user.click(screen.getByRole("button", { name: "Seguir editando" }));
    expect(pushMock).not.toHaveBeenCalled();
    expect(
      screen.getByRole("textbox", { name: "Edición pendiente" }),
    ).toHaveValue("Valor editado");
    await waitFor(() => expect(categories).toHaveFocus());
  });

  it("lets a clean page navigate without a dialog", async () => {
    const user = userEvent.setup();
    renderShell("/admin/products/product-id", <DirtyPage dirty={false} />);
    await user.click(
      within(desktopNavigation()).getByRole("link", { name: "Productos" }),
    );
    expect(pushMock).toHaveBeenCalledOnce();
    expect(pushMock).toHaveBeenCalledWith("/admin/products");
    expect(
      screen.queryByRole("dialog", { name: "Descartar cambios" }),
    ).not.toBeInTheDocument();
  });

  it("protects the mobile drawer and returns focus to its opener", async () => {
    const user = userEvent.setup();
    renderShell("/admin/products/product-id", <DirtyPage />);
    const opener = screen.getByRole("button", { name: "Abrir menú" });
    await user.click(opener);
    await user.click(
      within(
        screen.getByRole("navigation", { name: "Navegación móvil" }),
      ).getByRole("link", { name: "Panel" }),
    );
    expect(opener).toHaveAttribute("aria-expanded", "false");
    expect(pushMock).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Seguir editando" }));
    await waitFor(() => expect(opener).toHaveFocus());
    await user.click(opener);
    await user.click(
      within(
        screen.getByRole("navigation", { name: "Navegación móvil" }),
      ).getByRole("link", { name: "Categorías" }),
    );
    await user.click(screen.getByRole("button", { name: "Descartar cambios" }));
    expect(pushMock).toHaveBeenCalledOnce();
    expect(pushMock).toHaveBeenCalledWith("/admin/categories");
  });

  it("removes the dirty registration when its editor unmounts", async () => {
    const user = userEvent.setup();
    const page = renderShell("/admin/products/product-id", <DirtyPage />);
    page.rerender(
      <AdminNavigationGuardProvider>
        <AdminShell>
          <div>Sin formulario</div>
        </AdminShell>
      </AdminNavigationGuardProvider>,
    );
    await user.click(
      within(desktopNavigation()).getByRole("link", { name: "Panel" }),
    );
    expect(pushMock).toHaveBeenCalledOnce();
    expect(pushMock).toHaveBeenCalledWith("/admin");
    expect(
      screen.queryByRole("dialog", { name: "Descartar cambios" }),
    ).not.toBeInTheDocument();
  });
});
