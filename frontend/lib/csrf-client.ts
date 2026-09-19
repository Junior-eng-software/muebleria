import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "./csrf-constants";

const mutatingMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export class CsrfRecoveryError extends Error {
  constructor(public readonly status: number) {
    super("No fue posible preparar la protección CSRF.");
    this.name = "CsrfRecoveryError";
  }
}

export function readCsrfCookie(
  cookieHeader = document.cookie,
): string | undefined {
  const csrfCookie = cookieHeader
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${CSRF_COOKIE_NAME}=`));

  return csrfCookie?.slice(CSRF_COOKIE_NAME.length + 1);
}

async function recoverCsrfToken(): Promise<string> {
  let response = await fetch("/api/auth/csrf", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (response.status === 401) {
    const refreshResponse = await fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
      cache: "no-store",
    });

    if (!refreshResponse.ok) {
      throw new CsrfRecoveryError(refreshResponse.status);
    }

    response = new Response(null, { status: 204 });
  }

  if (!response.ok) {
    throw new CsrfRecoveryError(response.status);
  }

  const token = readCsrfCookie();

  if (!token) {
    throw new CsrfRecoveryError(500);
  }

  return token;
}

export async function csrfProtectedFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();

  if (!mutatingMethods.has(method)) {
    return fetch(input, {
      ...init,
      credentials: "include",
      cache: "no-store",
    });
  }

  const csrfToken = readCsrfCookie() ?? (await recoverCsrfToken());
  const headers = new Headers(init.headers);
  headers.set(CSRF_HEADER_NAME, csrfToken);

  return fetch(input, {
    ...init,
    method,
    headers,
    credentials: "include",
    cache: "no-store",
  });
}
