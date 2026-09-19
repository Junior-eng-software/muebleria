export const AUTH_ACCESS_COOKIE_NAME = "muebleria_access";
export const AUTH_REFRESH_COOKIE_NAME = "muebleria_refresh";

const authenticationCookieNames = new Set([
  AUTH_ACCESS_COOKIE_NAME,
  AUTH_REFRESH_COOKIE_NAME,
]);

export function getCookieValue(
  cookieHeader: string | null,
  cookieName: string,
): string | undefined {
  if (!cookieHeader) {
    return undefined;
  }

  const cookiePrefix = `${cookieName}=`;
  const cookie = cookieHeader
    .split(";")
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(cookiePrefix));

  return cookie?.slice(cookiePrefix.length);
}

/**
 * Keeps the BFF's server-to-server requests limited to the authentication
 * cookies that the API needs. The values remain opaque to application code.
 */
export function getAuthenticationCookieHeader(
  cookieHeader: string | null,
): string | undefined {
  if (!cookieHeader) {
    return undefined;
  }

  const authenticationCookies = cookieHeader
    .split(";")
    .map((cookie) => cookie.trim())
    .filter((cookie) =>
      authenticationCookieNames.has(cookie.slice(0, cookie.indexOf("="))),
    );

  return authenticationCookies.length > 0
    ? authenticationCookies.join("; ")
    : undefined;
}
