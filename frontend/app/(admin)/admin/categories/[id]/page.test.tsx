import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { AdminNavigationGuardProvider } from "../../../../../components/admin/shell/admin-navigation-guard";
import { AdminShell } from "../../../../../components/admin/shell/admin-shell";

import { ApiError } from "../../../../../lib/api";
import {
  addAttributeDefinition,
  getCategory,
  removeAttributeDefinition,
  updateAttributeDefinition,
  updateCategory,
} from "../../../../../lib/admin/categories";
import EditCategoryPage from "./page";

const replace = vi.fn();
const push = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/categories/category-id",
  useRouter: () => ({ replace, push }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, onClick, ...props }: ComponentProps<"a">) => (
    <a
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && href) push(href);
        event.preventDefault();
      }}
    >
      {children}
    </a>
  ),
}));
vi.mock("../../../../../components/auth/session-provider", () => ({
  useAuth: () => ({ signOut: vi.fn() }),
}));
vi.mock("../../../../../components/ui/modal", () => ({
  Modal: ({
    isOpen,
    children,
    title,
    description,
  }: {
    isOpen: boolean;
    children: React.ReactNode;
    title: string;
    description?: string;
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        {description && <p>{description}</p>}
        {children}
      </div>
    ) : null,
}));
vi.mock("../../../../../lib/admin/categories", () => ({
  addAttributeDefinition: vi.fn(),
  getCategory: vi.fn(),
  removeAttributeDefinition: vi.fn(),
  updateAttributeDefinition: vi.fn(),
  updateCategory: vi.fn(),
}));

const category = {
  id: "category-id",
  name: "Sillas",
  slug: "sillas",
  attributes: [
    {
      key: "material",
      name: "Material",
      dataType: "Text" as const,
      isFilterable: true,
    },
  ],
};

function renderPage() {
  return render(
    <AdminNavigationGuardProvider>
      <AdminShell>
        <EditCategoryPage params={{ id: "category-id" }} />
      </AdminShell>
    </AdminNavigationGuardProvider>,
  );
}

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
  if (originalShowModal)
    Object.defineProperty(
      HTMLDialogElement.prototype,
      "showModal",
      originalShowModal,
    );
  else Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  if (originalClose)
    Object.defineProperty(HTMLDialogElement.prototype, "close", originalClose);
  else Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});

function desktopNav() {
  return screen.getByRole("navigation", { name: "Navegación principal" });
}

function breadcrumbs() {
  return screen.getByRole("navigation", {
    name: "Navegación secundaria (breadcrumbs)",
  });
}

describe("EditCategoryPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("loads the category by id and updates its allowed fields", async () => {
    vi.mocked(getCategory).mockResolvedValue(category);
    vi.mocked(updateCategory).mockResolvedValue({
      ...category,
      name: "Sillas premium",
    });
    const user = userEvent.setup();
    renderPage();

    expect(screen.getByText("Cargando categoría...")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("Sillas")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Nombre de la categoría"));
    await user.type(
      screen.getByLabelText("Nombre de la categoría"),
      "Sillas premium",
    );
    await user.click(screen.getByRole("button", { name: "Guardar categoría" }));

    await waitFor(() =>
      expect(updateCategory).toHaveBeenCalledWith("category-id", {
        name: "Sillas premium",
        slug: "sillas",
      }),
    );
  });

  it("shows not found and conflict feedback without exposing implementation details", async () => {
    vi.mocked(getCategory).mockRejectedValueOnce(new ApiError(404));
    const notFound = renderPage();
    expect(
      await screen.findByText("Categoría no encontrada"),
    ).toBeInTheDocument();
    notFound.unmount();

    vi.mocked(getCategory).mockResolvedValueOnce(category);
    vi.mocked(updateCategory).mockRejectedValueOnce(
      new ApiError(409, undefined, { error: "Category slug already exists." }),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findByDisplayValue("Sillas");
    await user.type(screen.getByLabelText("Slug"), "-nuevo");
    await user.click(screen.getByRole("button", { name: "Guardar categoría" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Category slug already exists.",
    );
    expect(screen.getByLabelText("Slug")).toHaveValue("sillas-nuevo");
    await user.click(within(desktopNav()).getByRole("link", { name: "Panel" }));
    expect(
      screen.getByRole("dialog", { name: "Descartar cambios" }),
    ).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("creates, updates, and removes attributes while preserving a stable key", async () => {
    vi.mocked(getCategory).mockResolvedValue(category);
    vi.mocked(addAttributeDefinition).mockResolvedValue({
      ...category,
      attributes: [
        ...category.attributes,
        { key: "color", name: "Color", dataType: "Text", isFilterable: false },
      ],
    });
    vi.mocked(updateAttributeDefinition).mockResolvedValue({
      ...category,
      attributes: [{ ...category.attributes[0], name: "Material principal" }],
    });
    vi.mocked(removeAttributeDefinition).mockResolvedValue();
    const user = userEvent.setup();
    renderPage();

    await screen.findAllByText("Material");
    const section = screen
      .getByRole("heading", { name: "Atributos" })
      .closest("section");
    expect(section).not.toBeNull();
    const attributes = within(section!);
    await user.click(
      attributes.getByRole("button", { name: "Añadir atributo" }),
    );
    const createDialog = within(
      screen.getByRole("dialog", { name: "Nuevo atributo" }),
    );
    // This CRUD contract checks submitted values, not per-keystroke behavior.
    // Paste still emits real input events/RHF validation without one scheduled
    // wall-clock delay per character under parallel worker load.
    await user.click(
      createDialog.getByLabelText("Key (Identificador estable)"),
    );
    await user.paste("color");
    await user.click(
      createDialog.getByLabelText("Nombre (Visible para el usuario)"),
    );
    await user.paste("Color");
    await user.selectOptions(
      createDialog.getByLabelText("Tipo de dato"),
      "Text",
    );
    await user.click(
      createDialog.getByRole("button", { name: "Guardar atributo" }),
    );
    await waitFor(() =>
      expect(addAttributeDefinition).toHaveBeenCalledWith("category-id", {
        key: "color",
        name: "Color",
        dataType: "Text",
        isFilterable: false,
      }),
    );

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Nuevo atributo" }),
      ).not.toBeInTheDocument(),
    );
    expect(attributes.getAllByText("Color").length).toBeGreaterThan(0);
    await user.click(attributes.getAllByRole("button", { name: "Editar" })[0]);
    const editDialog = within(
      screen.getByRole("dialog", { name: "Editar atributo" }),
    );
    expect(
      editDialog.getByLabelText("Key (Identificador estable)"),
    ).toBeDisabled();
    await user.clear(
      editDialog.getByLabelText("Nombre (Visible para el usuario)"),
    );
    await user.paste("Material principal");
    await user.click(
      editDialog.getByRole("button", { name: "Guardar atributo" }),
    );
    await waitFor(() =>
      expect(updateAttributeDefinition).toHaveBeenCalledWith(
        "category-id",
        "material",
        {
          name: "Material principal",
          dataType: "Text",
          isFilterable: true,
        },
      ),
    );

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Editar atributo" }),
      ).not.toBeInTheDocument(),
    );
    expect(
      attributes.getAllByText("Material principal").length,
    ).toBeGreaterThan(0);
    await user.click(attributes.getAllByRole("button", { name: "Retirar" })[0]);
    const deleteDialog = within(
      screen.getByRole("dialog", { name: "Retirar atributo" }),
    );
    await user.click(
      deleteDialog.getByRole("button", { name: "Sí, retirar atributo" }),
    );
    await waitFor(() =>
      expect(removeAttributeDefinition).toHaveBeenCalledWith(
        "category-id",
        "material",
      ),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Retirar atributo" }),
      ).not.toBeInTheDocument(),
    );
    expect(
      attributes.queryByText("Material principal"),
    ).not.toBeInTheDocument();
    await user.click(within(desktopNav()).getByRole("link", { name: "Panel" }));
    expect(push).toHaveBeenCalledWith("/admin");
    expect(
      screen.queryByRole("dialog", { name: "Descartar cambios" }),
    ).not.toBeInTheDocument();
  });

  it("keeps a future attribute conflict visible in the confirmation dialog", async () => {
    vi.mocked(getCategory).mockResolvedValue(category);
    vi.mocked(removeAttributeDefinition).mockRejectedValue(
      new ApiError(409, undefined, { error: "Attribute is in use." }),
    );
    const user = userEvent.setup();
    renderPage();

    await screen.findAllByText("Material");
    await user.click(screen.getAllByRole("button", { name: "Retirar" })[0]);
    await user.click(
      screen.getByRole("button", { name: "Sí, retirar atributo" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Attribute is in use.",
    );
  });

  it("keeps an unsaved category name dirty while an attribute is persisted separately", async () => {
    vi.mocked(getCategory).mockResolvedValue(category);
    vi.mocked(addAttributeDefinition).mockResolvedValue({
      ...category,
      attributes: [
        ...category.attributes,
        { key: "color", name: "Color", dataType: "Text", isFilterable: false },
      ],
    });
    const user = userEvent.setup();
    renderPage();
    const name = await screen.findByLabelText("Nombre de la categoría");
    await user.type(name, " premium");
    await user.click(screen.getByRole("button", { name: "Añadir atributo" }));
    await user.type(
      screen.getByLabelText("Key (Identificador estable)"),
      "color",
    );
    await user.type(
      screen.getByLabelText("Nombre (Visible para el usuario)"),
      "Color",
    );
    await user.click(screen.getByRole("button", { name: "Guardar atributo" }));
    await waitFor(() => expect(addAttributeDefinition).toHaveBeenCalledOnce());
    expect(name).toHaveValue("Sillas premium");
    await user.click(within(desktopNav()).getByRole("link", { name: "Panel" }));
    expect(push).not.toHaveBeenCalled();
    expect(
      screen.getByRole("dialog", { name: "Descartar cambios" }),
    ).toBeInTheDocument();
  });

  it.each([
    ["Panel", "/admin"],
    ["Categorías", "/admin/categories"],
  ])(
    "lets a clean edit navigate to %s without prompting",
    async (label, href) => {
      vi.mocked(getCategory).mockResolvedValue(category);
      const user = userEvent.setup();
      renderPage();
      await screen.findByDisplayValue("Sillas");
      expect(
        screen.getByRole("button", { name: "Guardar categoría" }),
      ).toBeDisabled();
      await user.click(within(desktopNav()).getByRole("link", { name: label }));
      expect(push).toHaveBeenCalledWith(href);
      expect(
        screen.queryByRole("dialog", { name: "Descartar cambios" }),
      ).not.toBeInTheDocument();
    },
  );

  it.each([
    ["Panel", "/admin"],
    ["Categorías", "/admin/categories"],
  ])("blocks dirty name changes when navigating to %s", async (label, href) => {
    vi.mocked(getCategory).mockResolvedValue(category);
    const user = userEvent.setup();
    renderPage();
    const name = await screen.findByLabelText("Nombre de la categoría");
    await user.type(name, " premium");
    const link = within(desktopNav()).getByRole("link", { name: label });
    await user.click(link);
    expect(push).not.toHaveBeenCalled();
    expect(
      screen.getByRole("dialog", { name: "Descartar cambios" }),
    ).toHaveTextContent(
      "Tienes cambios sin guardar. Si sales ahora, se perderán los cambios realizados en este formulario.",
    );
    await user.click(screen.getByRole("button", { name: "Seguir editando" }));
    expect(name).toHaveValue("Sillas premium");
    expect(push).not.toHaveBeenCalled();
    await waitFor(() => expect(link).toHaveFocus());
    await user.click(link);
    await user.click(screen.getByRole("button", { name: "Descartar cambios" }));
    expect(push).toHaveBeenCalledOnce();
    expect(push).toHaveBeenCalledWith(href);
  });

  it("protects slug changes through the navigable breadcrumb", async () => {
    vi.mocked(getCategory).mockResolvedValue(category);
    const user = userEvent.setup();
    renderPage();
    await screen.findByDisplayValue("Sillas");
    await user.type(screen.getByLabelText("Slug"), "-nuevo");
    await user.click(
      within(breadcrumbs()).getByRole("link", { name: "Categorías" }),
    );
    expect(push).not.toHaveBeenCalled();
    expect(
      screen.getByRole("dialog", { name: "Descartar cambios" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Descartar cambios" }));
    expect(push).toHaveBeenCalledWith("/admin/categories");
  });

  it("uses the same guard from the mobile drawer", async () => {
    vi.mocked(getCategory).mockResolvedValue(category);
    const user = userEvent.setup();
    renderPage();
    const name = await screen.findByLabelText("Nombre de la categoría");
    await user.type(name, " premium");
    const opener = screen.getByRole("button", { name: "Abrir menú" });
    await user.click(opener);
    await user.click(
      within(
        screen.getByRole("navigation", { name: "Navegación móvil" }),
      ).getByRole("link", { name: "Panel" }),
    );
    expect(push).not.toHaveBeenCalled();
    expect(
      screen.getByRole("dialog", { name: "Descartar cambios" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Seguir editando" }));
    expect(name).toHaveValue("Sillas premium");
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("cancels directly when clean and confirms before cancelling when dirty", async () => {
    vi.mocked(getCategory).mockResolvedValue(category);
    const user = userEvent.setup();
    const clean = renderPage();
    await screen.findByDisplayValue("Sillas");
    await user.click(screen.getByRole("link", { name: "Cancelar" }));
    expect(push).toHaveBeenCalledWith("/admin/categories");
    expect(
      screen.queryByRole("dialog", { name: "Descartar cambios" }),
    ).not.toBeInTheDocument();
    clean.unmount();
    push.mockClear();

    renderPage();
    const name = await screen.findByLabelText("Nombre de la categoría");
    await user.type(name, " premium");
    await user.click(screen.getByRole("link", { name: "Cancelar" }));
    expect(push).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Descartar cambios" }));
    expect(push).toHaveBeenCalledWith("/admin/categories");
  });

  it("resets dirty after a successful save and navigates without a dialog", async () => {
    vi.mocked(getCategory).mockResolvedValue(category);
    vi.mocked(updateCategory).mockResolvedValue({
      ...category,
      name: "Sillas premium",
    });
    const user = userEvent.setup();
    renderPage();
    const name = await screen.findByLabelText("Nombre de la categoría");
    await user.type(name, " premium");
    const save = screen.getByRole("button", { name: "Guardar categoría" });
    expect(save).toBeEnabled();
    await user.click(save);
    await waitFor(() => expect(save).toBeDisabled());
    expect(updateCategory).toHaveBeenCalledOnce();
    await user.click(within(desktopNav()).getByRole("link", { name: "Panel" }));
    expect(push).toHaveBeenCalledWith("/admin");
    expect(
      screen.queryByRole("dialog", { name: "Descartar cambios" }),
    ).not.toBeInTheDocument();
  });

  it("does not update or show success when edit is clean", async () => {
    vi.mocked(getCategory).mockResolvedValue(category);
    const user = userEvent.setup();
    renderPage();
    await screen.findByDisplayValue("Sillas");
    const save = screen.getByRole("button", { name: "Guardar categoría" });
    expect(save).toBeDisabled();
    await user.click(save);
    expect(updateCategory).not.toHaveBeenCalled();
  });

  it("clears the registration when the edit form unmounts", async () => {
    vi.mocked(getCategory).mockResolvedValue(category);
    const user = userEvent.setup();
    const page = renderPage();
    const name = await screen.findByLabelText("Nombre de la categoría");
    await user.type(name, " premium");
    page.rerender(
      <AdminNavigationGuardProvider>
        <AdminShell>
          <div>Sin formulario</div>
        </AdminShell>
      </AdminNavigationGuardProvider>,
    );
    await user.click(within(desktopNav()).getByRole("link", { name: "Panel" }));
    expect(push).toHaveBeenCalledWith("/admin");
    expect(
      screen.queryByRole("dialog", { name: "Descartar cambios" }),
    ).not.toBeInTheDocument();
  });
});
