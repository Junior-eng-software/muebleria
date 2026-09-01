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
    message = "La solicitud a la API no pudo completarse."
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function getApiUrl(path: string): URL {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiBaseUrl) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }

  return new URL(path, apiBaseUrl);
}

let refreshInFlight: Promise<boolean> | undefined;

async function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(getApiUrl("/api/v1/auth/refresh"), {
      method: "POST",
      credentials: "include",
      cache: "no-store"
    })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = undefined;
      });
  }

  return refreshInFlight;
}

async function apiRequest(path: string, init: RequestInit = {}, retryOnUnauthorized = true): Promise<Response> {
  const response = await fetch(getApiUrl(path), {
    ...init,
    credentials: "include",
    cache: "no-store"
  });

  if (response.status !== 401 || !retryOnUnauthorized) {
    return response;
  }

  return (await refreshSession())
    ? apiRequest(path, init, false)
    : response;
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new ApiError(response.status);
  }

  return (await response.json()) as T;
}

export async function getHealth(): Promise<HealthResponse> {
  return readJson<HealthResponse>(await apiRequest("/health", {}, false));
}

export async function getCurrentSession(): Promise<Session> {
  return readJson<Session>(await apiRequest("/api/v1/auth/me"));
}

export async function login(email: string, password: string): Promise<Session> {
  await readJson<Session>(
    await apiRequest(
      "/api/v1/auth/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      },
      false
    )
  );

  return getCurrentSession();
}

export async function logout(): Promise<void> {
  const response = await apiRequest("/api/v1/auth/logout", { method: "POST" }, false);

  if (!response.ok) {
    throw new ApiError(response.status);
  }
}
