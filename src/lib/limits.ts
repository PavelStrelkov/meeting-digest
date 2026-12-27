/** Общее ограничение длины расшифровки для клиента и сервера. */
export const MAX_TEXT_CHARS = 20_000;

/** Сколько запросов с одного адреса разрешено за окно rate-limit. */
export const RATE_LIMIT_REQUESTS = 10;

/** Окно rate-limit для одного адреса. */
export const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
