import { ApiError } from "../api";
import { CSRF_ERROR_CODE } from "../csrf-constants";
import { validationFieldErrors } from "./category-errors";

export { validationFieldErrors };

export function productRequestMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "No fue posible completar la operación. Inténtalo de nuevo.";
  }

  switch (error.status) {
    case 400:
      return "Revisa los datos ingresados.";
    case 401:
      return "Tu sesión expiró. Inicia sesión nuevamente.";
    case 403:
      return error.body &&
        typeof error.body === "object" &&
        (error.body as { error?: { code?: string } }).error?.code ===
          CSRF_ERROR_CODE
        ? "La protección de la sesión no es válida. Vuelve a iniciar sesión."
        : "No tienes permiso para realizar esta operación.";
    case 404:
      return "El producto, su categoría o la fotografía ya no existe.";
    case 409: {
      const conflict =
        error.body && typeof error.body === "object"
          ? (error.body as { error?: unknown }).error
          : undefined;
      return typeof conflict === "string" && /slug/i.test(conflict)
        ? "Ese slug ya está en uso, incluso por un producto retirado. Elige otro."
        : "Los datos entran en conflicto con el estado actual. Revísalos y vuelve a intentar.";
    }
    case 503:
      return "El servicio no está disponible. Inténtalo de nuevo más tarde.";
    default:
      return error.status >= 500
        ? "El servicio no está disponible. Inténtalo de nuevo más tarde."
        : "No fue posible completar la operación. Inténtalo de nuevo.";
  }
}
