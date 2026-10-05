import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AdminNavigationGuardProvider } from "../../../../../components/admin/shell/admin-navigation-guard";
import { AdminShell } from "../../../../../components/admin/shell/admin-shell";
import { ApiError } from "../../../../../lib/api";
import { createCategory } from "../../../../../lib/admin/categories";
import NewCategoryPage from "./page";

const replace = vi.fn();
const push = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/categories/new",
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
        {description}
        <div>{children}</div>
      </div>
    ) : null,
}));
vi.mock("../../../../../lib/admin/categories", () => ({
  createCategory: vi.fn(),
}));

function renderPage() {
  return render(
    <AdminNavigationGuardProvider>
      <AdminShell>
        <NewCategoryPage />
      </AdminShell>
    </AdminNavigationGuardProvider>,
  );
}

describe("NewCategoryPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates category input before sending it through the BFF client", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole("button", { name: "Guardar categoría" }));

    expect(
      await screen.findByText("El nombre es obligatorio."),
    ).toBeInTheDocument();
    expect(createCategory).not.toHaveBeenCalled();
  });

  it("creates a category and navigates to the id-based detail route", async () => {
    vi.mocked(createCategory).mockResolvedValue({
      id: "new-id",
      name: "Sillas",
      slug: "sillas",
      attributes: [],
    });
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText("Nombre de la categoría"), "Sillas");
    await user.type(screen.getByLabelText("Slug"), "sillas");
    await user.click(screen.getByRole("button", { name: "Guardar categoría" }));

    await waitFor(() =>
      expect(createCategory).toHaveBeenCalledWith({
        name: "Sillas",
        slug: "sillas",
      }),
    );
    expect(replace).toHaveBeenCalledWith("/admin/categories/new-id");
  });

  it("shows safe validation and conflict feedback without a duplicate submit", async () => {
    let resolveRequest:
      | ((value: {
          id: string;
          name: string;
          slug: string;
          attributes: [];
        }) => void)
      | undefined;
    vi.mocked(createCategory).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText("Nombre de la categoría"), "Sillas");
    await user.click(screen.getByRole("button", { name: "Guardar categoría" }));
    expect(
      await screen.findByRole("button", { name: "Guardando..." }),
    ).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Guardando..." }));
    expect(createCategory).toHaveBeenCalledTimes(1);
    resolveRequest?.({
      id: "new-id",
      name: "Sillas",
      slug: "sillas",
      attributes: [],
    });
    await waitFor(() => expect(replace).toHaveBeenCalled());

    vi.mocked(createCategory).mockRejectedValueOnce(
      new ApiError(409, undefined, { error: "Category slug already exists." }),
    );
    await user.click(screen.getByRole("button", { name: "Guardar categoría" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Category slug already exists.",
    );
  });

  it("navigates freely from an untouched create form", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(
      within(
        screen.getByRole("navigation", { name: "Navegación principal" }),
      ).getByRole("link", { name: "Panel" }),
    );
    expect(push).toHaveBeenCalledWith("/admin");
    expect(
      screen.queryByRole("dialog", { name: "Descartar cambios" }),
    ).not.toBeInTheDocument();
  });

  it("protects unsaved create data and clears it on successful create", async () => {
    vi.mocked(createCategory).mockResolvedValue({
      id: "new-id",
      name: "Sillas",
      slug: "sillas",
      attributes: [],
    });
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText("Nombre de la categoría"), "Sillas");
    await user.type(screen.getByLabelText("Slug"), "sillas");
    await user.click(
      within(
        screen.getByRole("navigation", { name: "Navegación principal" }),
      ).getByRole("link", { name: "Categorías" }),
    );
    expect(push).not.toHaveBeenCalled();
    expect(
      screen.getByRole("dialog", { name: "Descartar cambios" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Seguir editando" }));
    expect(screen.getByLabelText("Nombre de la categoría")).toHaveValue(
      "Sillas",
    );
    await user.click(screen.getByRole("button", { name: "Guardar categoría" }));
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/admin/categories/new-id"),
    );
    await user.click(
      within(
        screen.getByRole("navigation", { name: "Navegación principal" }),
      ).getByRole("link", { name: "Panel" }),
    );
    expect(push).toHaveBeenCalledWith("/admin");
    expect(
      screen.queryByRole("dialog", { name: "Descartar cambios" }),
    ).not.toBeInTheDocument();
  });
});
