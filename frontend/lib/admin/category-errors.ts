import { ApiError } from "../api";
import { CSRF_ERROR_CODE } from "../csrf-constants";

type FieldErrors = Record<string, string>;

type ValidationProblem = {
  errors?: Record<string, string[]>;
};

function validationProblem(error: ApiError): ValidationProblem | undefined {
  if (!error.body || typeof error.body !== "object") {
    return undefined;
  }

  return error.body as ValidationProblem;
}

function firstMessage(value: unknown): string | undefined {
  return Array.isArray(value) && typeof value[0] === "string"
    ? value[0]
    : undefined;
}

export function validationFieldErrors(error: unknown): FieldErrors {
  if (!(error instanceof ApiError) || error.status !== 400) {
    return {};
  }

  const errors = validationProblem(error)?.errors;
  if (!errors) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(errors)
      .map(
        ([field, messages]) =>
          [
            field.charAt(0).toLowerCase() + field.slice(1),
            firstMessage(messages),
          ] as const,
      )
      .filter((entry): entry is [string, string] => Boolean(entry[1])),
  );
}

function conflictMessage(error: ApiError): string | undefined {
  if (!error.body || typeof error.body !== "object") {
    return undefined;
  }

  const value = (error.body as { error?: unknown }).error;
  return typeof value === "string" ? value : undefined;
}

export function categoryRequestMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "No fue posible completar la operación. Inténtalo de nuevo.";
  }

  switch (error.status) {
    case 400:
      return "Revisa los datos ingresados.";
    case 401:
      return "Tu sesión expiró. Inicia sesión nuevamente.";
    case 403:
      if (
        error.body &&
        typeof error.body === "object" &&
        (error.body as { error?: { code?: string } }).error?.code ===
          CSRF_ERROR_CODE
      ) {
        return "La protección de la sesión no es válida. Vuelve a iniciar sesión.";
      }
      return "No tienes permiso para realizar esta operación.";
    case 404:
      return "La categoría o el atributo ya no existe.";
    case 409:
      return conflictMessage(error) ?? "Existe un conflicto con esos datos.";
    default:
      return error.status >= 500
        ? "El servicio no está disponible. Inténtalo de nuevo más tarde."
        : "No fue posible completar la operación. Inténtalo de nuevo.";
  }
}
