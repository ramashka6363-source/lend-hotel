import type { ApiErrorBody, ApiResponse, FieldErrors } from "@/lib/booking/types";

const MAX_JSON_BODY_BYTES = 16 * 1024;
const NO_STORE = "no-store";

function buildHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  headers.set("Cache-Control", NO_STORE);
  headers.set("X-Content-Type-Options", "nosniff");
  return headers;
}

export function jsonSuccess<T>(data: T, status = 200, extraHeaders?: HeadersInit): Response {
  const body: ApiResponse<T> = { success: true, data };
  return Response.json(body, { status, headers: buildHeaders(extraHeaders) });
}

export function jsonError<Fields = FieldErrors>(
  status: number,
  error: ApiErrorBody<Fields>,
  extraHeaders?: HeadersInit,
): Response {
  const body: ApiResponse<never, Fields> = { success: false, error };
  return Response.json(body, { status, headers: buildHeaders(extraHeaders) });
}

export function validationErrorResponse(
  fields: FieldErrors,
  defaultMessage = "Проверьте правильность заполнения полей.",
): Response {
  const hasFields = Object.keys(fields).length > 0;
  return jsonError(400, {
    code: "VALIDATION_ERROR",
    message: fields.form ?? defaultMessage,
    ...(hasFields ? { fields } : {}),
  });
}

type BodyReadResult =
  | { ok: true; text: string }
  | { ok: false; reason: "too_large" | "read_error" };

async function readTextWithLimit(request: Request, maxBytes: number): Promise<BodyReadResult> {
  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const length = Number(contentLength);
    if (Number.isFinite(length) && length > maxBytes) {
      return { ok: false, reason: "too_large" };
    }
  }

  if (!request.body) {
    return { ok: true, text: "" };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      if (!value || value.byteLength === 0) {
        continue;
      }

      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, reason: "too_large" };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, reason: "read_error" };
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, text: new TextDecoder("utf-8").decode(merged) };
}

export type JsonObjectResult =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; response: Response };

export async function readJsonObject(request: Request): Promise<JsonObjectResult> {
  const contentType = (request.headers.get("content-type") ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    return {
      ok: false,
      response: jsonError(415, {
        code: "UNSUPPORTED_MEDIA_TYPE",
        message: "Ожидается JSON-запрос с Content-Type: application/json.",
      }),
    };
  }

  const readResult = await readTextWithLimit(request, MAX_JSON_BODY_BYTES);
  if (!readResult.ok) {
    if (readResult.reason === "too_large") {
      return {
        ok: false,
        response: jsonError(413, {
          code: "PAYLOAD_TOO_LARGE",
          message: "Слишком большой запрос.",
        }),
      };
    }
    return {
      ok: false,
      response: jsonError(400, {
        code: "INVALID_REQUEST",
        message: "Не удалось прочитать тело запроса.",
      }),
    };
  }

  const text = readResult.text.replace(/^\uFEFF/, "").trim();
  if (!text) {
    return {
      ok: false,
      response: jsonError(400, {
        code: "INVALID_REQUEST",
        message: "Тело запроса не должно быть пустым.",
      }),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      ok: false,
      response: jsonError(400, {
        code: "INVALID_REQUEST",
        message: "Тело запроса должно быть корректным JSON.",
      }),
    };
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      response: jsonError(400, {
        code: "INVALID_REQUEST",
        message: "Тело запроса должно быть JSON-объектом.",
      }),
    };
  }

  return { ok: true, value: parsed as Record<string, unknown> };
}
