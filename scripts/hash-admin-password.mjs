#!/usr/bin/env node
import { randomBytes, scryptSync } from "node:crypto";
import process from "node:process";
import { emitKeypressEvents } from "node:readline";

const SCRYPT_N = 16_384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_MAXMEM = 64 * 1024 * 1024;
const KEY_BYTES = 64;
const SALT_BYTES = 16;
const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 256;

function hashAdminPassword(password) {
  const salt = randomBytes(SALT_BYTES);
  const derived = scryptSync(password, salt, KEY_BYTES, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: SCRYPT_MAXMEM,
  });
  return `scrypt:${SCRYPT_N}:${SCRYPT_R}:${SCRYPT_P}:${salt.toString("hex")}:${derived.toString("hex")}`;
}

async function readFromPipe() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString("utf8");
  return (text.split(/\r?\n/, 1)[0] ?? "").replace(/\r$/, "");
}

async function promptHidden(question) {
  process.stdout.write(question);
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    if (typeof stdin.setRawMode !== "function") {
      reject(new Error("Не удалось включить скрытый ввод пароля."));
      return;
    }

    emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let value = "";
    const cleanup = () => {
      stdin.off("keypress", onKeypress);
      stdin.setRawMode(false);
      stdin.pause();
    };

    const onKeypress = (str, key) => {
      if (key?.ctrl && key.name === "c") {
        cleanup();
        process.stdout.write("\n");
        process.exit(130);
      }
      if (key?.name === "return" || key?.name === "enter") {
        cleanup();
        process.stdout.write("\n");
        resolve(value);
        return;
      }
      if (key?.name === "backspace") {
        if (value.length > 0) {
          const chars = Array.from(value);
          chars.pop();
          value = chars.join("");
        }
        return;
      }
      if (str && !key?.ctrl && !key?.meta && !/[\u0000-\u001F\u007F]/.test(str)) {
        value += str;
      }
    };

    stdin.on("keypress", onKeypress);
  });
}

async function main() {
  let password;

  if (typeof process.env.ADMIN_PASSWORD === "string" && process.env.ADMIN_PASSWORD !== "") {
    password = process.env.ADMIN_PASSWORD;
  } else if (process.stdin.isTTY && process.stdout.isTTY) {
    password = await promptHidden("Пароль администратора: ");
    const confirmation = await promptHidden("Повторите пароль: ");
    if (password !== confirmation) {
      process.stderr.write("Пароли не совпадают. Повторите попытку.\n");
      process.exit(1);
    }
  } else {
    password = await readFromPipe();
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    process.stderr.write(
      `Пароль должен содержать не менее ${MIN_PASSWORD_LENGTH} символов.\n`,
    );
    process.exit(1);
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    process.stderr.write(
      `Пароль не должен превышать ${MAX_PASSWORD_LENGTH} символов.\n`,
    );
    process.exit(1);
  }

  const hash = hashAdminPassword(password);
  process.stderr.write(
    "Готово. Укажите строку ниже как значение ADMIN_PASSWORD_HASH в .env.local " +
      "и перезапустите сервер. Пароль нигде не сохраняется.\n",
  );
  process.stdout.write(`${hash}\n`);
}

main().catch((error) => {
  process.stderr.write(
    `Ошибка генерации хеша: ${error instanceof Error ? error.message : "неизвестная ошибка"}\n`,
  );
  process.exit(1);
});
