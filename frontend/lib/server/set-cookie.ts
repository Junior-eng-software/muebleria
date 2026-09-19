type HeadersWithGetSetCookie = Headers & {
  getSetCookie?: () => string[];
};

/** Splits a combined Set-Cookie value without splitting the comma in Expires. */
export function splitSetCookieHeader(headerValue: string): string[] {
  const cookies: string[] = [];
  let start = 0;
  let insideExpiresAttribute = false;

  for (let index = 0; index < headerValue.length; index += 1) {
    if (headerValue.slice(index, index + 8).toLowerCase() === "expires=") {
      insideExpiresAttribute = true;
      index += 7;
      continue;
    }

    if (headerValue[index] === ";") {
      insideExpiresAttribute = false;
      continue;
    }

    const startsNextCookie = /^,\s*[^=;,\s]+\s*=/.test(
      headerValue.slice(index),
    );

    if (
      headerValue[index] === "," &&
      (!insideExpiresAttribute || startsNextCookie)
    ) {
      cookies.push(headerValue.slice(start, index).trim());
      start = index + 1;
    }
  }

  cookies.push(headerValue.slice(start).trim());
  return cookies.filter(Boolean);
}

export function getSetCookieHeaders(headers: Headers): string[] {
  const nativeGetSetCookie = (headers as HeadersWithGetSetCookie).getSetCookie;

  if (nativeGetSetCookie) {
    return nativeGetSetCookie.call(headers);
  }

  const combinedHeader = headers.get("set-cookie");
  return combinedHeader ? splitSetCookieHeader(combinedHeader) : [];
}
