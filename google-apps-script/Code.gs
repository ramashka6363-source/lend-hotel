/**
 * Google Apps Script Web App для бронирований лесного отеля.
 *
 * Назначение:
 * - хранить бронирования только в листе Bookings;
 * - принимать подписанные POST-запросы от серверного Route Handler Next.js;
 * - атомарно проверять пересечения дат и записывать бронь под LockService.
 *
 * Каталог, цены и вместимость номеров в скрипт не копируются: их проверяет
 * серверный код Next.js до подписания запроса. Здесь проверяются формат и
 * целостность входных данных, даты, пересечения и сохранность листа.
 */

const SHEET_NAME = "Bookings";
const HEADERS = [
  "bookingId",
  "createdAt",
  "roomId",
  "checkIn",
  "checkOut",
  "guestCount",
  "guestName",
  "guestPhone",
  "guestEmail",
  "totalPrice",
  "status",
  "adminNote",
];

const STATUS_CONFIRMED = "confirmed";
const STATUS_CANCELLED = "cancelled";
const ALLOWED_STATUSES = [STATUS_CONFIRMED, STATUS_CANCELLED];

const ALLOWED_ACTIONS = [
  "checkAvailability",
  "createBooking",
  "listBookings",
  "getBooking",
  "updateBookingStatus",
];

const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;
const NONCE_TTL_SECONDS = 10 * 60;
const LOCK_TIMEOUT_MS = 10000;

/** Запускается вручную в редакторе Apps Script для создания/проверки листа Bookings. */
function setupSpreadsheet() {
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(LOCK_TIMEOUT_MS)) {
    throw createAppError_("LOCK_TIMEOUT", "Не удалось получить блокировку таблицы.");
  }

  try {
    const spreadsheet = getSpreadsheet_();
    let sheet = spreadsheet.getSheetByName(SHEET_NAME);

    if (!sheet) {
      sheet = spreadsheet.insertSheet(SHEET_NAME);
    }

    const values = sheet.getDataRange().getValues();
    const hasAnyData = values.some((row) =>
      row.some((cell) => cell !== "" && cell !== null && cell !== undefined),
    );

    if (!hasAnyData) {
      sheet.clear();
      sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    } else {
      const headerRow = values[0] || [];
      for (let i = 0; i < HEADERS.length; i += 1) {
        if (String(headerRow[i] || "").trim() !== HEADERS[i]) {
          throw createAppError_(
            "SHEET_SETUP_CONFLICT",
            "Лист Bookings уже содержит данные с другой структурой колонок. Не перезаписываю его.",
          );
        }
      }

      for (let c = HEADERS.length; c < headerRow.length; c += 1) {
        if (String(headerRow[c] || "").trim() !== "") {
          throw createAppError_(
            "SHEET_SETUP_CONFLICT",
            "В листе Bookings есть лишние колонки. Оставьте только 12 колонок из инструкции.",
          );
        }
      }
    }

    sheet.setFrozenRows(1);
    sheet.setFrozenColumns(1);

    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#e8eef1");
    headerRange.setFontColor("#142520");

    // Текстовый формат не даёт Google Sheets превратить даты и контакты в формулы/числа.
    ["B:B", "D:E", "G:I", "L:L"].forEach((range) => {
      sheet.getRange(range).setNumberFormat("@");
    });

    SpreadsheetApp.flush();

    return `Лист ${SHEET_NAME} настроен. Колонки: ${HEADERS.join(", ")}`;
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return errorResponse_("METHOD_NOT_ALLOWED", "Используйте POST-запрос.");
}

function doPost(e) {
  try {
    if (
      !e ||
      !e.postData ||
      typeof e.postData.contents !== "string" ||
      !e.postData.contents.trim()
    ) {
      return errorResponse_("INVALID_REQUEST", "Пустой или некорректный запрос.");
    }
    if (e.postData.contents.length > 30000) {
      return errorResponse_("INVALID_REQUEST", "Слишком большой запрос.");
    }

    let envelope;
    try {
      envelope = JSON.parse(e.postData.contents);
    } catch (parseError) {
      return errorResponse_("INVALID_REQUEST", "Тело запроса должно быть корректным JSON.");
    }

    const request = verifyEnvelope_(envelope);
    const data = dispatchAction_(request.action, request.payload);

    return successResponse_(data);
  } catch (error) {
    if (error && error.appCode) {
      return errorResponse_(error.appCode, error.message || "Ошибка запроса.");
    }

    console.error(
      `[apps-script] internal error: ${error && error.message ? error.message : String(error)}`,
    );

    return errorResponse_("INTERNAL_ERROR", "Внутренняя ошибка сервера.");
  }
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function successResponse_(data) {
  return jsonResponse_({
    success: true,
    data: data === undefined ? null : data,
    error: null,
  });
}

function errorResponse_(code, message) {
  return jsonResponse_({
    success: false,
    data: null,
    error: { code: code, message: message },
  });
}

function createAppError_(code, message) {
  const error = new Error(message);
  error.appCode = code;
  return error;
}

function isPlainObject_(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function verifyEnvelope_(envelope) {
  if (!isPlainObject_(envelope)) {
    throw createAppError_("INVALID_REQUEST", "Конверт запроса должен быть JSON-объектом.");
  }

  if (envelope.version !== 1) {
    throw createAppError_("INVALID_REQUEST", "Неподдерживаемая версия запроса.");
  }

  const action = envelope.action;
  if (typeof action !== "string" || ALLOWED_ACTIONS.indexOf(action) === -1) {
    throw createAppError_("INVALID_ACTION", "Неизвестное действие.");
  }

  const timestamp = envelope.timestamp;
  if (
    typeof timestamp !== "number" ||
    !isFinite(timestamp) ||
    Math.floor(timestamp) !== timestamp
  ) {
    throw createAppError_("INVALID_REQUEST", "Некорректная метка времени запроса.");
  }

  if (Math.abs(Date.now() - timestamp) > MAX_CLOCK_SKEW_MS) {
    throw createAppError_(
      "UNAUTHORIZED",
      "Запрос устарел или время сервера не совпадает с временем Apps Script.",
    );
  }

  const nonce = envelope.nonce;
  if (
    typeof nonce !== "string" ||
    nonce.length < 16 ||
    nonce.length > 128 ||
    !/^[A-Za-z0-9_-]+$/.test(nonce)
  ) {
    throw createAppError_("INVALID_REQUEST", "Некорректный nonce запроса.");
  }

  const payloadString = envelope.payload;
  if (typeof payloadString !== "string" || payloadString.length > 20000) {
    throw createAppError_("INVALID_REQUEST", "Некорректное поле payload.");
  }

  const signature = envelope.signature;
  if (typeof signature !== "string" || !/^[0-9a-fA-F]{64}$/.test(signature)) {
    throw createAppError_("UNAUTHORIZED", "Не удалось проверить подпись запроса.");
  }

  const secret = PropertiesService.getScriptProperties().getProperty(
    "APPS_SCRIPT_SIGNING_SECRET",
  );
  if (!secret || secret.length < 16) {
    console.error("[apps-script] APPS_SCRIPT_SIGNING_SECRET is missing or too short");
    throw createAppError_("UNAUTHORIZED", "Не удалось проверить подпись запроса.");
  }

  const canonical = [
    String(envelope.version),
    action,
    String(timestamp),
    nonce,
    payloadString,
  ].join("\n");
  const expectedSignature = hmacHex_(canonical, secret);

  if (!constantTimeEqual_(expectedSignature, signature.toLowerCase())) {
    throw createAppError_("UNAUTHORIZED", "Неверная подпись запроса.");
  }

  let payload;
  try {
    payload = JSON.parse(payloadString);
  } catch (payloadError) {
    throw createAppError_(
      "INVALID_REQUEST",
      "Поле payload должно содержать корректный JSON.",
    );
  }

  if (!isPlainObject_(payload)) {
    throw createAppError_("INVALID_REQUEST", "Поле payload должно быть JSON-объектом.");
  }

  const cache = CacheService.getScriptCache();
  const nonceKey = `nonce:${nonce}`;
  if (cache.get(nonceKey)) {
    throw createAppError_("REPLAY_DETECTED", "Повторный запрос отклонён.");
  }
  cache.put(nonceKey, "1", NONCE_TTL_SECONDS);

  return { action: action, payload: payload };
}

function hmacHex_(value, secret) {
  const bytes = Utilities.computeHmacSha256Signature(value, secret);
  let hex = "";

  for (let i = 0; i < bytes.length; i += 1) {
    const byte = bytes[i] & 0xff;
    hex += (byte < 16 ? "0" : "") + byte.toString(16);
  }

  return hex;
}

function constantTimeEqual_(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) {
    return false;
  }

  let mismatch = 0;
  for (let i = 0; i < left.length; i += 1) {
    mismatch |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }

  return mismatch === 0;
}

function dispatchAction_(action, payload) {
  switch (action) {
    case "checkAvailability":
      return handleCheckAvailability_(payload);
    case "createBooking":
      return handleCreateBooking_(payload);
    case "listBookings":
      return handleListBookings_(payload);
    case "getBooking":
      return handleGetBooking_(payload);
    case "updateBookingStatus":
      return handleUpdateBookingStatus_(payload);
    default:
      throw createAppError_("INVALID_ACTION", "Неизвестное действие.");
  }
}

function getSpreadsheet_() {
  const properties = PropertiesService.getScriptProperties();
  const spreadsheetId = String(properties.getProperty("SPREADSHEET_ID") || "").trim();

  if (spreadsheetId) {
    try {
      return SpreadsheetApp.openById(spreadsheetId);
    } catch (openError) {
      throw createAppError_(
        "SHEET_NOT_CONFIGURED",
        "Не удалось открыть таблицу по SPREADSHEET_ID из свойств скрипта.",
      );
    }
  }

  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) {
    throw createAppError_(
      "SHEET_NOT_CONFIGURED",
      "Скрипт не привязан к таблице. Привяжите его к Google Spreadsheet или задайте SPREADSHEET_ID.",
    );
  }

  return active;
}

function getHotelTimeZone_() {
  const configured = String(
    PropertiesService.getScriptProperties().getProperty("HOTEL_TIMEZONE") || "",
  ).trim();
  return configured || Session.getScriptTimeZone();
}

function readSheetData_() {
  const sheet = getSpreadsheet_().getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw createAppError_(
      "SHEET_NOT_CONFIGURED",
      "Лист Bookings не найден. Запустите setupSpreadsheet в редакторе Apps Script.",
    );
  }

  const values = sheet.getDataRange().getValues();
  if (!values || values.length === 0) {
    throw createAppError_(
      "SHEET_NOT_CONFIGURED",
      "Лист Bookings не настроен. Запустите setupSpreadsheet в редакторе Apps Script.",
    );
  }

  const headerRow = values[0].map((cell) => String(cell).trim());
  const columnIndex = {};

  for (let i = 0; i < HEADERS.length; i += 1) {
    const index = headerRow.indexOf(HEADERS[i]);
    if (index === -1) {
      throw createAppError_(
        "SHEET_NOT_CONFIGURED",
        `В листе Bookings отсутствует колонка ${HEADERS[i]}.`,
      );
    }
    columnIndex[HEADERS[i]] = index;
  }

  const rows = [];
  for (let r = 1; r < values.length; r += 1) {
    if (isEmptyRow_(values[r])) {
      continue;
    }
    rows.push({
      sheetRow: r + 1,
      data: mapRowToBooking_(values[r], columnIndex),
    });
  }

  return {
    sheet: sheet,
    headerRow: headerRow,
    columnIndex: columnIndex,
    rows: rows,
  };
}

function isEmptyRow_(row) {
  for (let i = 0; i < row.length; i += 1) {
    if (row[i] !== "" && row[i] !== null && row[i] !== undefined) {
      return false;
    }
  }
  return true;
}

function mapRowToBooking_(row, columnIndex) {
  return {
    bookingId: toTrimmedString_(row[columnIndex.bookingId]),
    createdAt: normalizeTimestampCell_(row[columnIndex.createdAt]),
    roomId: toTrimmedString_(row[columnIndex.roomId]),
    checkIn: normalizeDateCell_(row[columnIndex.checkIn]),
    checkOut: normalizeDateCell_(row[columnIndex.checkOut]),
    guestCount: toFiniteNumberCell_(row[columnIndex.guestCount], "guestCount"),
    guestName: toTrimmedString_(row[columnIndex.guestName]),
    guestPhone: toTrimmedString_(row[columnIndex.guestPhone]),
    guestEmail: toTrimmedString_(row[columnIndex.guestEmail]),
    totalPrice: toFiniteNumberCell_(row[columnIndex.totalPrice], "totalPrice"),
    status: toTrimmedString_(row[columnIndex.status]),
    adminNote: toTrimmedString_(row[columnIndex.adminNote]),
  };
}

function toTrimmedString_(value) {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value).trim();
}

function toFiniteNumberCell_(value, fieldName) {
  if (typeof value === "number" && isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (isFinite(parsed)) {
      return parsed;
    }
  }

  throw createAppError_(
    "SHEET_DATA_ERROR",
    `Некорректное числовое значение поля ${fieldName} в листе Bookings.`,
  );
}

function normalizeTimestampCell_(value) {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return toTrimmedString_(value);
}

function normalizeDateCell_(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, getHotelTimeZone_(), "yyyy-MM-dd");
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
    return match ? match[1] : trimmed;
  }

  return toTrimmedString_(value);
}

function findOverlap_(rows, candidate) {
  for (let i = 0; i < rows.length; i += 1) {
    const item = rows[i];
    const booking = item.data;

    if (candidate.ignoreBookingId && booking.bookingId === candidate.ignoreBookingId) {
      continue;
    }
    if (booking.status !== STATUS_CONFIRMED || booking.roomId !== candidate.roomId) {
      continue;
    }

    const existingIn = parseDateOnly_(booking.checkIn);
    const existingOut = parseDateOnly_(booking.checkOut);
    if (!existingIn || !existingOut || existingIn.epochDay >= existingOut.epochDay) {
      throw createAppError_(
        "SHEET_DATA_ERROR",
        `Повреждённые даты бронирования ${booking.bookingId || `в строке ${item.sheetRow}`}.`,
      );
    }

    if (
      candidate.checkIn.epochDay < existingOut.epochDay &&
      existingIn.epochDay < candidate.checkOut.epochDay
    ) {
      return item;
    }
  }

  return null;
}

function generateBookingId_(rows, now) {
  const timeZone = getHotelTimeZone_();
  const datePart = Utilities.formatDate(now, timeZone, "yyyyMMdd");

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const randomPart = Utilities.getUuid().replace(/-/g, "").slice(0, 6).toUpperCase();
    const bookingId = `LH-${datePart}-${randomPart}`;
    const exists = rows.some((item) => item.data.bookingId === bookingId);
    if (!exists) {
      return bookingId;
    }
  }

  throw createAppError_("INTERNAL_ERROR", "Не удалось сгенерировать ID бронирования.");
}

function handleCheckAvailability_(payload) {
  const range = validateDateRange_(payload);
  const sheetData = readSheetData_();
  const conflict = findOverlap_(sheetData.rows, {
    roomId: range.roomId,
    checkIn: range.checkIn,
    checkOut: range.checkOut,
  });

  // Не раскрываем данные занятой брони: только факт доступности.
  return {
    roomId: range.roomId,
    checkIn: range.checkIn.iso,
    checkOut: range.checkOut.iso,
    available: !conflict,
  };
}

function handleCreateBooking_(payload) {
  const input = validateCreateBooking_(payload);
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(LOCK_TIMEOUT_MS)) {
    throw createAppError_(
      "LOCK_TIMEOUT",
      "Сервис бронирования временно занят. Попробуйте ещё раз через несколько секунд.",
    );
  }

  try {
    // Перечитываем лист внутри блокировки: между проверкой и записью могла
    // появиться другая подтверждённая бронь.
    const sheetData = readSheetData_();
    const conflict = findOverlap_(sheetData.rows, {
      roomId: input.roomId,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
    });

    if (conflict) {
      throw createAppError_(
        "DATES_UNAVAILABLE",
        "Выбранные даты уже заняты. Пожалуйста, выберите другие даты.",
      );
    }

    const now = new Date();
    const booking = {
      bookingId: generateBookingId_(sheetData.rows, now),
      createdAt: now.toISOString(),
      roomId: input.roomId,
      checkIn: input.checkIn.iso,
      checkOut: input.checkOut.iso,
      guestCount: input.guestCount,
      guestName: input.guestName,
      guestPhone: input.guestPhone,
      guestEmail: input.guestEmail,
      totalPrice: input.totalPrice,
      status: STATUS_CONFIRMED,
      adminNote: "",
    };

    const columnCount = Math.max(sheetData.headerRow.length, HEADERS.length);
    const row = new Array(columnCount).fill("");
    for (let c = 0; c < HEADERS.length; c += 1) {
      const header = HEADERS[c];
      row[sheetData.columnIndex[header]] = booking[header];
    }

    const targetRow = sheetData.sheet.getLastRow() + 1;
    sheetData.sheet.getRange(targetRow, 1, 1, columnCount).setValues([row]);
    SpreadsheetApp.flush();

    return { booking: booking };
  } finally {
    lock.releaseLock();
  }
}

function handleListBookings_(payload) {
  const filters = validateListFilters_(payload);
  const sheetData = readSheetData_();
  const bookings = [];

  for (let i = 0; i < sheetData.rows.length; i += 1) {
    const booking = sheetData.rows[i].data;
    if (filters.status && booking.status !== filters.status) {
      continue;
    }
    if (filters.roomId && booking.roomId !== filters.roomId) {
      continue;
    }
    bookings.push(booking);
  }

  bookings.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  return { bookings: bookings };
}

function handleGetBooking_(payload) {
  const bookingId = validateBookingId_(payload);
  const sheetData = readSheetData_();

  for (let i = 0; i < sheetData.rows.length; i += 1) {
    if (sheetData.rows[i].data.bookingId === bookingId) {
      return { booking: sheetData.rows[i].data };
    }
  }

  throw createAppError_("BOOKING_NOT_FOUND", "Бронирование не найдено.");
}

function handleUpdateBookingStatus_(payload) {
  const bookingId = validateBookingId_(payload);

  if (
    typeof payload.status !== "string" ||
    ALLOWED_STATUSES.indexOf(payload.status) === -1
  ) {
    throw validationError_("Недопустимый статус бронирования.");
  }
  const nextStatus = payload.status;
  const hasAdminNote = payload.adminNote !== undefined;
  const nextAdminNote = hasAdminNote ? validateAdminNote_(payload.adminNote) : null;

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_TIMEOUT_MS)) {
    throw createAppError_(
      "LOCK_TIMEOUT",
      "Сервис бронирования временно занят. Попробуйте ещё раз через несколько секунд.",
    );
  }

  try {
    const sheetData = readSheetData_();
    let target = null;

    for (let i = 0; i < sheetData.rows.length; i += 1) {
      if (sheetData.rows[i].data.bookingId === bookingId) {
        target = sheetData.rows[i];
        break;
      }
    }

    if (!target) {
      throw createAppError_("BOOKING_NOT_FOUND", "Бронирование не найдено.");
    }

    const booking = target.data;

    // Возврат в confirmed не должен создавать пересечение с другой бронью.
    if (nextStatus === STATUS_CONFIRMED) {
      const ownCheckIn = parseDateOnly_(booking.checkIn);
      const ownCheckOut = parseDateOnly_(booking.checkOut);
      if (
        !ownCheckIn ||
        !ownCheckOut ||
        ownCheckIn.epochDay >= ownCheckOut.epochDay
      ) {
        throw createAppError_(
          "SHEET_DATA_ERROR",
          "У бронирования повреждены даты, статус нельзя изменить на confirmed.",
        );
      }

      const conflict = findOverlap_(sheetData.rows, {
        roomId: booking.roomId,
        checkIn: ownCheckIn,
        checkOut: ownCheckOut,
        ignoreBookingId: bookingId,
      });

      if (conflict) {
        throw createAppError_(
          "DATES_UNAVAILABLE",
          "Нельзя восстановить бронь: её даты уже заняты другой подтверждённой бронью.",
        );
      }
    }

    const sheet = sheetData.sheet;
    sheet
      .getRange(target.sheetRow, sheetData.columnIndex.status + 1)
      .setValue(nextStatus);

    if (hasAdminNote) {
      sheet
        .getRange(target.sheetRow, sheetData.columnIndex.adminNote + 1)
        .setValue(nextAdminNote);
    }

    SpreadsheetApp.flush();

    booking.status = nextStatus;
    if (hasAdminNote) {
      booking.adminNote = nextAdminNote;
    }

    return { booking: booking };
  } finally {
    lock.releaseLock();
  }
}

function validationError_(message) {
  return createAppError_("VALIDATION_ERROR", message);
}

function validateDateRange_(payload) {
  const roomId = validateRoomId_(payload.roomId);
  const checkIn = validateDateField_(payload.checkIn, "Дата заезда");
  const checkOut = validateDateField_(payload.checkOut, "Дата выезда");

  if (checkIn.epochDay >= checkOut.epochDay) {
    throw validationError_("Дата выезда должна быть позже даты заезда.");
  }

  if (checkIn.epochDay < getTodayEpochDay_()) {
    throw validationError_("Дата заезда не может быть в прошлом.");
  }

  return { roomId: roomId, checkIn: checkIn, checkOut: checkOut };
}

function validateCreateBooking_(payload) {
  const range = validateDateRange_(payload);

  return {
    roomId: range.roomId,
    checkIn: range.checkIn,
    checkOut: range.checkOut,
    guestCount: validateGuestCount_(payload.guestCount),
    guestName: validateGuestName_(payload.guestName),
    guestPhone: validateGuestPhone_(payload.guestPhone),
    guestEmail: validateGuestEmail_(payload.guestEmail),
    totalPrice: validateTotalPrice_(payload.totalPrice),
  };
}

function validateRoomId_(value) {
  if (typeof value !== "string") {
    throw validationError_("Не указан идентификатор домика.");
  }

  const roomId = value.trim();
  if (roomId.length < 1 || roomId.length > 100 || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(roomId)) {
    throw validationError_("Некорректный идентификатор домика.");
  }

  return roomId;
}

function validateDateField_(value, label) {
  const parsed = parseDateOnly_(value);
  if (!parsed) {
    throw validationError_(`${label}: ожидается дата в формате ГГГГ-ММ-ДД.`);
  }
  return parsed;
}

function validateGuestCount_(value) {
  if (
    typeof value !== "number" ||
    !isFinite(value) ||
    Math.floor(value) !== value ||
    value < 1 ||
    value > 20
  ) {
    throw validationError_("Количество гостей должно быть целым числом от 1 до 20.");
  }
  return value;
}

function validateGuestName_(value) {
  if (typeof value !== "string") {
    throw validationError_("Укажите имя гостя.");
  }

  const name = value.trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 200) {
    throw validationError_("Имя гостя должно содержать от 2 до 200 символов.");
  }
  if (/[\u0000-\u001F\u007F]/.test(name)) {
    throw validationError_("Имя гостя содержит недопустимые символы.");
  }
  if (/^[=+@-]/.test(name)) {
    throw validationError_("Имя гостя не должно начинаться с символа =, +, @ или -.");
  }

  return name;
}

function validateGuestPhone_(value) {
  if (typeof value !== "string") {
    throw validationError_("Укажите телефон гостя.");
  }

  const phone = value.trim();
  if (phone.length < 5 || phone.length > 30 || !/^\+?[0-9()\- ]+$/.test(phone)) {
    throw validationError_("Телефон должен содержать только цифры, пробелы, скобки, дефис и знак + в начале.");
  }

  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    throw validationError_("Телефон должен содержать от 10 до 15 цифр.");
  }

  return phone;
}

function validateGuestEmail_(value) {
  if (typeof value !== "string") {
    throw validationError_("Укажите email гостя.");
  }

  const email = value.trim().toLowerCase();
  if (
    email.length < 5 ||
    email.length > 254 ||
    /[\u0000-\u0020\u007F]/.test(email) ||
    /^[=+@-]/.test(email) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
  ) {
    throw validationError_("Укажите корректный email гостя.");
  }

  return email;
}

function validateTotalPrice_(value) {
  if (
    typeof value !== "number" ||
    !isFinite(value) ||
    Math.floor(value) !== value ||
    value <= 0 ||
    value > 100000000
  ) {
    throw validationError_("Некорректная стоимость бронирования.");
  }
  return value;
}

function validateAdminNote_(value) {
  if (typeof value !== "string") {
    throw validationError_("Заметка администратора должна быть строкой.");
  }

  const note = value.replace(/\r\n?/g, "\n").trim();
  if (note.length > 1000) {
    throw validationError_("Заметка администратора не должна превышать 1000 символов.");
  }
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(note)) {
    throw validationError_("Заметка администратора содержит недопустимые символы.");
  }

  return note;
}

function validateBookingId_(payload) {
  const value = payload.bookingId;
  if (typeof value !== "string") {
    throw validationError_("Не указан идентификатор бронирования.");
  }

  const bookingId = value.trim();
  if (bookingId.length < 1 || bookingId.length > 64 || !/^[A-Za-z0-9_-]+$/.test(bookingId)) {
    throw validationError_("Некорректный идентификатор бронирования.");
  }

  return bookingId;
}

function validateListFilters_(payload) {
  const filters = { status: "", roomId: "" };

  if (payload.status !== undefined && payload.status !== null && payload.status !== "") {
    if (
      typeof payload.status !== "string" ||
      ALLOWED_STATUSES.indexOf(payload.status) === -1
    ) {
      throw validationError_("Недопустимый статус для фильтра списка броней.");
    }
    filters.status = payload.status;
  }

  if (payload.roomId !== undefined && payload.roomId !== null && payload.roomId !== "") {
    filters.roomId = validateRoomId_(payload.roomId);
  }

  return filters;
}

function getTodayEpochDay_() {
  const todayIso = Utilities.formatDate(new Date(), getHotelTimeZone_(), "yyyy-MM-dd");
  const parsed = parseDateOnly_(todayIso);
  if (!parsed) {
    throw createAppError_("INTERNAL_ERROR", "Не удалось определить текущую дату отеля.");
  }
  return parsed.epochDay;
}

/**
 * Строгий разбор даты без времени: 2026-02-31 отклоняется, а не превращается
 * в март. Возвращает номер дня от эпохи для корректного сравнения интервалов.
 */
function parseDateOnly_(value) {
  if (typeof value !== "string") {
    return null;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const utcMillis = Date.UTC(year, month - 1, day);
  const date = new Date(utcMillis);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return {
    epochDay: Math.floor(utcMillis / 86400000),
    iso: `${match[1]}-${match[2]}-${match[3]}`,
  };
}

