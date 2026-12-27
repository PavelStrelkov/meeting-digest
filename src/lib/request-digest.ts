import type { SummarizeFailure, SummarizeSuccess } from './types';

/** Сколько ждём ответ сервера: он может сделать до двух запросов к модели по 45 секунд. */
export const CLIENT_TIMEOUT_MS = 120_000;

/** Пауза перед автоматическим повтором при обрыве соединения. */
export const NETWORK_RETRY_DELAY_MS = 1_200;

export const OFFLINE_MESSAGE = 'Нет подключения к интернету. Проверьте Wi‑Fi или мобильный интернет и нажмите «Повторить».';
export const NETWORK_ERROR_MESSAGE = 'Не получилось связаться с сервером. Проверьте соединение и нажмите «Повторить».';
export const TIMEOUT_MESSAGE = 'Сервер не ответил вовремя. Нажмите «Повторить» — текст остался в поле.';
export const SERVER_ERROR_MESSAGE = 'Сервер ответил ошибкой. Нажмите «Повторить».';

export type DigestOutcome = { ok: true; data: SummarizeSuccess } | { ok: false; message: string };

export type RequestDigestOptions = {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  retryDelayMs?: number;
  /** Проверка связи браузера. По умолчанию — `navigator.onLine`. */
  isOnline?: () => boolean;
  /** Ожидание перед повтором. В тестах подменяется, чтобы не ждать по-настоящему. */
  wait?: (ms: number) => Promise<void>;
};

/** Сколько всего попыток при обрыве соединения: первая и одна автоматическая. */
const ATTEMPTS = 2;

/** Есть ли у браузера соединение с сетью (не путать с доступностью сервера). */
export function isBrowserOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

function defaultWait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createTimeoutSignal(timeoutMs: number): AbortSignal | undefined {
  if (typeof AbortSignal === 'undefined') return undefined;
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(timeoutMs);
  const controller = new AbortController();
  setTimeout(() => controller.abort(), timeoutMs);
  return controller.signal;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError');
}

/**
 * Отправляет расшифровку на сервер и честно рассказывает, что пошло не так:
 *
 * - браузер вообще без сети → «Нет подключения к интернету» (запрос не уходит);
 * - обрыв соединения при запросе → одна автоматическая повторная попытка,
 *   и только потом сообщение пользователю;
 * - ответ сервера с ошибкой (модель не ответила, лимит запросов и т.п.) →
 *   текст от сервера, повторов нет — пользователь сам нажимает «Повторить»;
 * - сервер не уложился в отведённое время → отдельное сообщение про таймаут.
 */
export async function requestDigest(text: string, options: RequestDigestOptions = {}): Promise<DigestOutcome> {
  const {
    fetchImpl = fetch,
    timeoutMs = CLIENT_TIMEOUT_MS,
    retryDelayMs = NETWORK_RETRY_DELAY_MS,
    isOnline = isBrowserOnline,
    wait = defaultWait,
  } = options;

  if (!isOnline()) return { ok: false, message: OFFLINE_MESSAGE };

  const body = JSON.stringify({ text });

  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    try {
      const response = await fetchImpl('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal: createTimeoutSignal(timeoutMs),
      });
      const payload = (await response.json().catch(() => null)) as SummarizeSuccess | SummarizeFailure | null;

      if (!payload || !response.ok || 'error' in payload) {
        const message = payload && 'error' in payload ? payload.error.message : SERVER_ERROR_MESSAGE;
        return { ok: false, message };
      }
      return { ok: true, data: payload };
    } catch (error) {
      if (isAbortError(error)) return { ok: false, message: TIMEOUT_MESSAGE };

      // Оборвалась связь. Пробуем ещё раз, если попытки остались и сеть на месте.
      if (attempt === ATTEMPTS) return { ok: false, message: NETWORK_ERROR_MESSAGE };
      if (!isOnline()) return { ok: false, message: OFFLINE_MESSAGE };
      await wait(retryDelayMs);
    }
  }

  return { ok: false, message: NETWORK_ERROR_MESSAGE };
}
