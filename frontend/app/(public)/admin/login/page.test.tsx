import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError, login } from "../../../../lib/api";
import AdminLoginPage from "./page";

const replace = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("../../../../lib/api", () => ({
  ApiError: class ApiError extends Error {
    constructor(public readonly status: number) {
      super();
    }
  },
  login: vi.fn(),
}));

describe("AdminLoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates required fields before sending the form", async () => {
    const user = userEvent.setup();
    render(<AdminLoginPage />);

    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(
      await screen.findByText("El email es obligatorio."),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("La contraseña es obligatoria."),
    ).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it("navigates to the protected page after a successful login", async () => {
    vi.mocked(login).mockResolvedValue({
      userId: "user-1",
      email: "admin@example.test",
      roles: ["Admin"],
    });
    const user = userEvent.setup();
    render(<AdminLoginPage />);

    await user.type(screen.getByLabelText("Email"), "admin@example.test");
    await user.type(screen.getByLabelText("Contraseña"), "ValidPassword1!");
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(replace).toHaveBeenCalledWith("/admin");
  });

  it.each([
    [401, "Las credenciales no son válidas."],
    [
      429,
      "Demasiados intentos. Espera un momento antes de volver a intentarlo.",
    ],
  ])("shows a controlled message for HTTP %s", async (status, message) => {
    vi.mocked(login).mockRejectedValue(new ApiError(status));
    const user = userEvent.setup();
    render(<AdminLoginPage />);

    await user.type(screen.getByLabelText("Email"), "admin@example.test");
    await user.type(screen.getByLabelText("Contraseña"), "ValidPassword1!");
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(await screen.findByText(message)).toBeInTheDocument();
  });
});
