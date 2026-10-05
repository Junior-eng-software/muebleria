import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProductFormStepper } from "./product-form-stepper";

const steps = [
  { id: "product-general", label: "Información general" },
  { id: "product-attributes", label: "Atributos" },
  { id: "product-photos", label: "Fotografías" },
];

describe("ProductFormStepper", () => {
  it("renders three keyboard-accessible controls without validation semantics", async () => {
    const user = userEvent.setup();
    const onStepClick = vi.fn();
    render(
      <ProductFormStepper
        steps={steps}
        activeStep={1}
        onStepClick={onStepClick}
      />,
    );

    const general = screen.getByRole("button", {
      name: "Información general (anterior)",
    });
    const attributes = screen.getByRole("button", {
      name: "Atributos (actual)",
    });
    const photos = screen.getByRole("button", {
      name: "Fotografías (pendiente)",
    });
    expect(general).toBeEnabled();
    expect(attributes).toHaveAttribute("aria-current", "step");
    expect(photos).toBeEnabled();
    expect(screen.queryByText(/completado|validado/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /completado|validado/i }),
    ).not.toBeInTheDocument();
    await user.click(general);
    await user.click(photos);
    photos.focus();
    await user.keyboard("{Enter}");
    expect(onStepClick.mock.calls).toEqual([[0], [2], [2]]);
  });

  it("keeps the compact mobile label and progress in sync with the active step", () => {
    const onStepClick = vi.fn();
    const page = render(
      <ProductFormStepper
        steps={steps}
        activeStep={0}
        onStepClick={onStepClick}
      />,
    );
    expect(screen.getByText("Paso 1 de 3")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "1",
    );

    page.rerender(
      <ProductFormStepper
        steps={steps}
        activeStep={2}
        onStepClick={onStepClick}
      />,
    );
    expect(screen.getByText("Paso 3 de 3")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuetext",
      "Paso 3 de 3: Fotografías",
    );
    expect(
      screen.getByRole("button", { name: "Fotografías (actual)" }),
    ).toHaveAttribute("aria-current", "step");
  });
});
