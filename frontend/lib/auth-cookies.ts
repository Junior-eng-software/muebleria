const authenticationCookieNames = new Set([
  "muebleria_access",
  "muebleria_refresh",
]);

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
