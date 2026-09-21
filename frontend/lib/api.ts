export type HealthResponse = {
  status: string;
};

export type Session = {
  userId: string;
  email: string;
  roles: string[];
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message = "La solicitud a la API no pudo completarse.",
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function getAuthenticationUrl(path: string): string {
  return path;
}

let refreshInFlight: Promise<boolean> | undefined;

async function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(getAuthenticationUrl("/api/auth/refresh"), {
      method: "POST",
      credentials: "include",
      cache: "no-store",
    })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = undefined;
      });
  }

  return refreshInFlight;
}

async function apiRequest(
  path: string,
  init: RequestInit = {},
  retryOnUnauthorized = true,
  csrfProtected = false,
): Promise<Response> {
  const response = csrfProtected
    ? await csrfProtectedFetch(getAuthenticationUrl(path), init)
    : await fetch(getAuthenticationUrl(path), {
        ...init,
        credentials: "include",
        cache: "no-store",
      });

  if (response.status !== 401 || !retryOnUnauthorized) {
    return response;
  }

  return (await refreshSession())
    ? apiRequest(path, init, false, csrfProtected)
    : response;
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorBody = await response.json().catch(() => undefined);
    throw new ApiError(response.status, undefined, errorBody);
  }

  return (await response.json()) as T;
}

/**
 * Reads a JSON endpoint through the existing same-origin session and CSRF
 * pipeline. ApiError preserves both status and parsed error payload for UI.
 */
export async function apiJson<T>(
  path: string,
  init: RequestInit = {},
  csrfProtected = false,
): Promise<T> {
  const response = await apiRequest(path, init, true, csrfProtected);

  if (response.status === 204) {
    return undefined as T;
  }

  return readJson<T>(response);
}

export async function getHealth(): Promise<HealthResponse> {
  return readJson<HealthResponse>(
    await fetch("/api/health", {
      credentials: "include",
      cache: "no-store",
    }),
  );
}

export async function getCurrentSession(): Promise<Session> {
  return readJson<Session>(await apiRequest("/api/auth/me"));
}

export async function login(email: string, password: string): Promise<Session> {
  await readJson<Session>(
    await apiRequest(
      "/api/auth/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      },
      false,
    ),
  );

  return getCurrentSession();
}

export async function logout(): Promise<void> {
  const response = await apiRequest(
    "/api/auth/logout",
    { method: "POST" },
    false,
    true,
  );

  if (!response.ok) {
    throw new ApiError(response.status);
  }
}
import { csrfProtectedFetch } from "./csrf-client";
