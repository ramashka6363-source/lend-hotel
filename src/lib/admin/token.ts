import { createHmac, timingSafeEqual } from "node:crypto";

import type { AdminAuthConfig } from "./config";
import { ADMIN_SESSION_TTL_SECONDS } from "./constants";

const TOKEN_VERSION = "v1";
const MAX_TOKEN_LENGTH = 1_024;
const MAX_PAYLOAD_LENGTH = 512;
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;
const SIGNATURE_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const CLOCK_SKEW_SECONDS = 60;

export type AdminSession = {
  expiresAt: Date;
};

type SessionPayload = {
  v: 1;
  iat: number;
  exp: number;
  sub: string;
  cred: string;
};

function signTokenData(data: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(data).digest();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isSafeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}

/** Создаёт подписанный stateless-токен сессии администратора. */
export function createAdminSessionToken(
  config: AdminAuthConfig,
  nowMs: number = Date.now(),
): { token: string; expiresAt: Date } {
  const issuedAt = Math.floor(nowMs / 1_000);
  const expiresAtSeconds = issuedAt + ADMIN_SESSION_TTL_SECONDS;
  const payload: SessionPayload = {
    v: 1,
    iat: issuedAt,
    exp: expiresAtSeconds,
    sub: config.subject,
    cred: config.credentialTag,
  };
  const payloadPart = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signedPart = `${TOKEN_VERSION}.${payloadPart}`;
  const signaturePart = signTokenData(signedPart, config.sessionSecret).toString("base64url");

  return {
    token: `${signedPart}.${signaturePart}`,
    expiresAt: new Date(expiresAtSeconds * 1_000),
  };
}

/**
 * Проверяет подпись, срок действия и привязку к текущим логину и хешу пароля.
 * Любая ошибка формата трактуется как отсутствие сессии.
 */
export function verifyAdminSessionToken(
  token: string,
  config: AdminAuthConfig,
  nowMs: number = Date.now(),
): AdminSession | null {
  if (!token || token.length > MAX_TOKEN_LENGTH) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== TOKEN_VERSION) {
    return null;
  }

  const [, payloadPart, signaturePart] = parts;
  if (
    !payloadPart ||
    payloadPart.length > MAX_PAYLOAD_LENGTH ||
    !BASE64URL_PATTERN.test(payloadPart) ||
    !SIGNATURE_PATTERN.test(signaturePart)
  ) {
    return null;
  }

  const signedPart = `${TOKEN_VERSION}.${payloadPart}`;
  const expectedSignature = signTokenData(signedPart, config.sessionSecret);
  let providedSignature: Buffer;
  try {
    providedSignature = Buffer.from(signaturePart, "base64url");
  } catch {
    return null;
  }

  if (
    providedSignature.length !== expectedSignature.length ||
    !timingSafeEqual(providedSignature, expectedSignature)
  ) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  if (!isRecord(parsed) || parsed.v !== 1) {
    return null;
  }

  const { iat, exp, sub, cred } = parsed;
  if (
    !isSafeInteger(iat) ||
    !isSafeInteger(exp) ||
    typeof sub !== "string" ||
    typeof cred !== "string"
  ) {
    return null;
  }

  const nowSeconds = Math.floor(nowMs / 1_000);
  if (
    iat > nowSeconds + CLOCK_SKEW_SECONDS ||
    exp <= nowSeconds ||
    exp <= iat ||
    exp - iat > ADMIN_SESSION_TTL_SECONDS
  ) {
    return null;
  }

  if (sub !== config.subject || cred !== config.credentialTag) {
    return null;
  }

  return { expiresAt: new Date(exp * 1_000) };
}
