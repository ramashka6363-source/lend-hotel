import { createHash, scryptSync, timingSafeEqual } from "node:crypto";

export { ADMIN_SESSION_TTL_SECONDS } from "./constants";

const PASSWORD_HASH_ALGORITHM = "scrypt";
const SCRYPT_N = 16_384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_MAXMEM = 64 * 1024 * 1024;
const PASSWORD_HASH_KEY_BYTES = 64;
const PASSWORD_HASH_SALT_BYTES = 16;

const MIN_SCRYPT_N = 1_024;
const MAX_SCRYPT_N = 32_768;
const MAX_SCRYPT_R = 8;
const MAX_SCRYPT_P = 4;

const PLACEHOLDER_PATTERN = /^(replace-with|change-me|your[-_]|example)|REPLACE_ME/i;

export type ParsedPasswordHash = {
  N: number;
  r: number;
  p: number;
  salt: Buffer;
  hash: Buffer;
  maxmem: number;
};

export type AdminAuthConfig = {
  /** Нормализованный логин: без пробелов по краям и в нижнем регистре. */
  login: string;
  passwordHash: ParsedPasswordHash;
  passwordHashRaw: string;
  sessionSecret: string;
  /** Короткий отпечаток логина для полезной нагрузки cookie. */
  subject: string;
  /** Короткий отпечаток хеша пароля: смена пароля завершает старые сессии. */
  credentialTag: string;
};

function isPlaceholder(value: string): boolean {
  return PLACEHOLDER_PATTERN.test(value);
}

function parseHexBytes(part: string, minBytes: number, maxBytes: number): Buffer | null {
  if (!/^[0-9a-fA-F]+$/.test(part) || part.length % 2 !== 0) {
    return null;
  }

  const bytes = Buffer.from(part, "hex");
  if (bytes.length < minBytes || bytes.length > maxBytes) {
    return null;
  }

  return bytes;
}

function parseStrictInteger(part: string): number | null {
  if (!/^[1-9][0-9]*$/.test(part)) {
    return null;
  }

  const value = Number(part);
  return Number.isSafeInteger(value) ? value : null;
}

/**
 * Разбирает хеш формата
 * scrypt:N:r:p:<saltHex>:<derivedKeyHex>.
 * Разделитель «:» выбран вместо «$», чтобы Next.js не раскрывал части хеша
 * как переменные окружения при загрузке .env.local.
 * Формат совпадает с scripts/hash-admin-password.mjs.
 */
export function parseAdminPasswordHash(value: string): ParsedPasswordHash | null {
  const parts = value.split(":");
  if (parts.length !== 6 || parts[0] !== PASSWORD_HASH_ALGORITHM) {
    return null;
  }

  const N = parseStrictInteger(parts[1]);
  const r = parseStrictInteger(parts[2]);
  const p = parseStrictInteger(parts[3]);

  if (
    N === null ||
    r === null ||
    p === null ||
    N < MIN_SCRYPT_N ||
    N > MAX_SCRYPT_N ||
    (N & (N - 1)) !== 0 ||
    r > MAX_SCRYPT_R ||
    p > MAX_SCRYPT_P
  ) {
    return null;
  }

  const salt = parseHexBytes(parts[4], 16, 64);
  const hash = parseHexBytes(parts[5], 32, 64);
  if (!salt || !hash) {
    return null;
  }

  return {
    N,
    r,
    p,
    salt,
    hash,
    maxmem: Math.max(SCRYPT_MAXMEM, 256 * N * r),
  };
}

/** Читает и проверяет серверную конфигурацию администратора. */
export function readAdminAuthConfig(): AdminAuthConfig | null {
  const loginRaw = process.env.ADMIN_LOGIN?.trim() ?? "";
  const passwordHashRaw = process.env.ADMIN_PASSWORD_HASH?.trim() ?? "";
  const sessionSecret = process.env.SESSION_SECRET?.trim() ?? "";

  if (
    !loginRaw ||
    loginRaw.length > 254 ||
    /[\u0000-\u001F\u007F]/.test(loginRaw) ||
    isPlaceholder(loginRaw)
  ) {
    return null;
  }

  if (!passwordHashRaw || isPlaceholder(passwordHashRaw)) {
    return null;
  }

  const passwordHash = parseAdminPasswordHash(passwordHashRaw);
  if (!passwordHash) {
    return null;
  }

  if (!sessionSecret || isPlaceholder(sessionSecret) || Buffer.byteLength(sessionSecret, "utf8") < 32) {
    return null;
  }

  const login = loginRaw.toLowerCase();
  const subject = createHash("sha256")
    .update(`lend-hotel:admin:${login}`)
    .digest("hex")
    .slice(0, 32);
  const credentialTag = createHash("sha256")
    .update(`lend-hotel:admin-credential:${passwordHashRaw}`)
    .digest("hex")
    .slice(0, 32);

  return {
    login,
    passwordHash,
    passwordHashRaw,
    sessionSecret,
    subject,
    credentialTag,
  };
}

export function isAdminAuthConfigured(): boolean {
  return readAdminAuthConfig() !== null;
}

export function verifyAdminPassword(password: string, parsed: ParsedPasswordHash): boolean {
  if (password.length < 1 || password.length > 256) {
    return false;
  }

  const derived = scryptSync(password, parsed.salt, parsed.hash.length, {
    N: parsed.N,
    r: parsed.r,
    p: parsed.p,
    maxmem: parsed.maxmem,
  });

  return derived.length === parsed.hash.length && timingSafeEqual(derived, parsed.hash);
}

/**
 * Проверяет логин и пароль. scrypt выполняется в любом случае, чтобы по
 * времени ответа нельзя было определить, существует ли такой логин.
 */
export function verifyAdminCredentials(
  input: { login: string; password: string },
  config: AdminAuthConfig,
): boolean {
  const loginDigest = createHash("sha256")
    .update(input.login.trim().toLowerCase())
    .digest();
  const expectedDigest = createHash("sha256").update(config.login).digest();
  const loginMatches = timingSafeEqual(loginDigest, expectedDigest);
  const passwordMatches = verifyAdminPassword(input.password, config.passwordHash);

  return loginMatches && passwordMatches;
}

export const ADMIN_PASSWORD_HASH_PARAMS = {
  algorithm: PASSWORD_HASH_ALGORITHM,
  N: SCRYPT_N,
  r: SCRYPT_R,
  p: SCRYPT_P,
  keyBytes: PASSWORD_HASH_KEY_BYTES,
  saltBytes: PASSWORD_HASH_SALT_BYTES,
  maxmem: SCRYPT_MAXMEM,
} as const;
