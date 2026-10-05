export type Step = {
  id: string;
  label: string;
};

interface ProductFormStepperProps {
  steps: Step[];
  activeStep: number;
  onStepClick: (index: number) => void;
}

export function ProductFormStepper({
  steps,
  activeStep,
  onStepClick,
}: ProductFormStepperProps) {
  return (
    <div className="mb-8" aria-label="Progreso del formulario">
      {/* Mobile Stepper */}
      <div className="block md:hidden">
        <div className="mb-2 flex items-center justify-between text-sm font-medium">
          <span>
            Paso {activeStep + 1} de {steps.length}
          </span>
          <span>{steps[activeStep]?.label}</span>
        </div>
        <div
          className="flex h-2 w-full overflow-hidden rounded-full bg-gray-200"
          role="progressbar"
          aria-label="Sección actual del formulario"
          aria-valuenow={activeStep + 1}
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuetext={`Paso ${activeStep + 1} de ${steps.length}: ${steps[activeStep]?.label}`}
        >
          <div
            className="flex flex-col justify-center overflow-hidden whitespace-nowrap bg-black text-center text-white transition-all duration-300 motion-reduce:transition-none"
            style={{ width: `${((activeStep + 1) / steps.length) * 100}%` }}
          ></div>
        </div>
      </div>

      {/* Desktop Stepper */}
      <div className="hidden md:block">
        <ol className="flex w-full items-center">
          {steps.map((step, index) => {
            const isPrevious = index < activeStep;
            const isActive = index === activeStep;
            const status = isPrevious
              ? "anterior"
              : isActive
                ? "actual"
                : "pendiente";

            return (
              <li
                key={step.id}
                className={`flex w-full items-center ${
                  index !== steps.length - 1
                    ? "after:inline-block after:h-px after:w-full after:border-b after:border-gray-200 after:content-['']"
                    : ""
                } ${
                  isPrevious && index !== steps.length - 1
                    ? "after:border-black"
                    : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => onStepClick(index)}
                  className="group flex shrink-0 items-center rounded pr-4 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
                  aria-current={isActive ? "step" : undefined}
                  aria-label={`${step.label} (${status})`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                      isPrevious
                        ? "bg-black text-white"
                        : isActive
                          ? "border-2 border-black bg-white text-black"
                          : "border-2 border-gray-300 bg-white text-gray-500"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span
                    className={`ml-3 whitespace-nowrap text-sm font-medium ${
                      isPrevious || isActive ? "text-black" : "text-gray-500"
                    }`}
                  >
                    {step.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
