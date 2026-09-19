import { NextResponse } from "next/server";

import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "../csrf-constants";
import { AUTH_REFRESH_COOKIE_NAME, getCookieValue } from "../auth-cookies";
import { getSetCookieHeaders } from "./set-cookie";

const TOKEN_VERSION = "v1";
const TOKEN_RANDOM_BYTES = 32;
const REFRESH_SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const MAX_CLOCK_SKEW_SECONDS = 60;

const textEncoder = new TextEncoder();

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

function getCsrfSecret(): Uint8Array {
  const secret = process.env.CSRF_SECRET;

  if (!secret || textEncoder.encode(secret).byteLength < 32) {
    throw new Error("CSRF_SECRET must contain at least 32 bytes.");
  }

  return textEncoder.encode(secret);
}

export function assertCsrfConfigured(): void {
  getCsrfSecret();
}

async function importHmacKey(usages: KeyUsage[]): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    toArrayBuffer(getCsrfSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    usages,
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";

  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }

  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array | undefined {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    return undefined;
  }

  try {
    const paddingLength = (4 - (value.length % 4)) % 4;
    const base64 =
      value.replaceAll("-", "+").replaceAll("_", "/") +
      "=".repeat(paddingLength);
    const binary = atob(base64);
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  } catch {
    return undefined;
  }
}

function createSignedMessage(
  payload: string,
  sessionBinding: string,
): Uint8Array {
  return textEncoder.encode(
    `${payload}.${sessionBinding.length}:${sessionBinding}`,
  );
}

export async function createCsrfToken(
  sessionBinding: string,
  nowMilliseconds = Date.now(),
): Promise<string> {
  const issuedAt = Math.floor(nowMilliseconds / 1000);
  const nonce = new Uint8Array(TOKEN_RANDOM_BYTES);
  crypto.getRandomValues(nonce);
  const payload = `${TOKEN_VERSION}.${issuedAt}.${toBase64Url(nonce)}`;
  const key = await importHmacKey(["sign"]);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    toArrayBuffer(createSignedMessage(payload, sessionBinding)),
  );

  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifyCsrfToken(
  token: string,
  sessionBinding: string,
  nowMilliseconds = Date.now(),
): Promise<boolean> {
  const segments = token.split(".");

  if (segments.length !== 4 || segments[0] !== TOKEN_VERSION) {
    return false;
  }

  const issuedAt = Number(segments[1]);
  const nonce = fromBase64Url(segments[2]);
  const signature = fromBase64Url(segments[3]);
  const now = Math.floor(nowMilliseconds / 1000);

  if (
    !Number.isSafeInteger(issuedAt) ||
    issuedAt > now + MAX_CLOCK_SKEW_SECONDS ||
    now - issuedAt > REFRESH_SESSION_MAX_AGE_SECONDS ||
    nonce?.byteLength !== TOKEN_RANDOM_BYTES ||
    !signature
  ) {
    return false;
  }

  const key = await importHmacKey(["verify"]);
  const payload = segments.slice(0, 3).join(".");
  return crypto.subtle.verify(
    "HMAC",
    key,
    toArrayBuffer(signature),
    toArrayBuffer(createSignedMessage(payload, sessionBinding)),
  );
}

async function tokensMatch(left: string, right: string): Promise<boolean> {
  const key = await importHmacKey(["sign", "verify"]);
  const leftSignature = await crypto.subtle.sign(
    "HMAC",
    key,
    toArrayBuffer(textEncoder.encode(left)),
  );

  return crypto.subtle.verify(
    "HMAC",
    key,
    leftSignature,
    toArrayBuffer(textEncoder.encode(right)),
  );
}

export async function validateCsrfRequest(request: Request): Promise<boolean> {
  const cookieHeader = request.headers.get("cookie");
  const csrfCookie = getCookieValue(cookieHeader, CSRF_COOKIE_NAME);
  const csrfHeader = request.headers.get(CSRF_HEADER_NAME);
  const refreshSession = getCookieValue(cookieHeader, AUTH_REFRESH_COOKIE_NAME);

  if (!csrfCookie || !csrfHeader || !refreshSession) {
    return false;
  }

  return (
    (await tokensMatch(csrfCookie, csrfHeader)) &&
    (await verifyCsrfToken(csrfCookie, refreshSession))
  );
}

function getRefreshSessionFromResponse(response: Response):
  | {
      value: string;
      expires?: Date;
    }
  | undefined {
  const refreshCookie = getSetCookieHeaders(response.headers).find((cookie) =>
    cookie.startsWith(`${AUTH_REFRESH_COOKIE_NAME}=`),
  );

  if (!refreshCookie) {
    return undefined;
  }

  const value = refreshCookie.slice(
    AUTH_REFRESH_COOKIE_NAME.length + 1,
    refreshCookie.indexOf(";"),
  );

  if (!value) {
    return undefined;
  }

  const expiresValue = /(?:^|;\s*)Expires=([^;]+)/i.exec(refreshCookie)?.[1];
  const expires = expiresValue ? new Date(expiresValue) : undefined;

  return {
    value,
    expires:
      expires && Number.isFinite(expires.getTime()) ? expires : undefined,
  };
}

function getCsrfCookieExpiration(expires?: Date): Date {
  return (
    expires ?? new Date(Date.now() + REFRESH_SESSION_MAX_AGE_SECONDS * 1000)
  );
}

export async function issueCsrfCookie(
  response: NextResponse,
  sessionBinding: string,
  expires?: Date,
): Promise<void> {
  response.cookies.set({
    name: CSRF_COOKIE_NAME,
    value: await createCsrfToken(sessionBinding),
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: getCsrfCookieExpiration(expires),
  });
}

export async function issueCsrfCookieFromSessionResponse(
  response: NextResponse,
): Promise<boolean> {
  const refreshSession = getRefreshSessionFromResponse(response);

  if (!refreshSession) {
    return false;
  }

  await issueCsrfCookie(response, refreshSession.value, refreshSession.expires);
  return true;
}

export function clearCsrfCookie(response: NextResponse): void {
  response.cookies.set({
    name: CSRF_COOKIE_NAME,
    value: "",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: new Date(0),
    maxAge: 0,
  });
}
