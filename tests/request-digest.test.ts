import { describe, expect, it, vi } from 'vitest';
import {
  NETWORK_ERROR_MESSAGE,
  NETWORK_RETRY_DELAY_MS,
  OFFLINE_MESSAGE,
  SERVER_ERROR_MESSAGE,
  TIMEOUT_MESSAGE,
  requestDigest,
} from '@/lib/request-digest';

const SUCCESS = {
  summary: 'Договорились выпустить первую версию в пятницу.',
  tasks: [{ title: 'Подготовить макет', assignee: 'Аня', due: null }],
  meta: { model: 'deepseek-v4.1-flash', durationMs: 2100 },
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function abortError(): Error {
  const error = new Error('прервано');
  error.name = 'AbortError';
  return error;
}

const online = () => true;
const instantWait = async () => {};

describe('requestDigest', () => {
  it('отправляет текст на /api/summarize и возвращает разобранный ответ', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(SUCCESS));

    const outcome = await requestDigest('Текст встречи', { fetchImpl: fetchImpl as unknown as typeof fetch, isOnline: online });

    expect(outcome).toEqual({ ok: true, data: SUCCESS });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/summarize');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({ text: 'Текст встречи' });
  });

  it('без сети вообще не отправляет запрос и говорит про интернет', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(SUCCESS));

    const outcome = await requestDigest('Текст встречи', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      isOnline: () => false,
    });

    expect(outcome).toEqual({ ok: false, message: OFFLINE_MESSAGE });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('при обрыве связи один раз повторяет запрос и возвращает результат', async () => {
    const fetchImpl = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse(SUCCESS));
    const wait = vi.fn(instantWait);

    const outcome = await requestDigest('Текст встречи', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      isOnline: online,
      wait,
    });

    expect(outcome).toEqual({ ok: true, data: SUCCESS });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(wait).toHaveBeenCalledWith(NETWORK_RETRY_DELAY_MS);
  });

  it('если связь не вернулась — сообщает об ошибке соединения после двух попыток', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    const wait = vi.fn(instantWait);

    const outcome = await requestDigest('Текст встречи', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      isOnline: online,
      wait,
    });

    expect(outcome).toEqual({ ok: false, message: NETWORK_ERROR_MESSAGE });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(wait).toHaveBeenCalledTimes(1);
  });

  it('если сеть пропала между попытками — говорит про интернет', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    const wait = vi.fn(instantWait);
    let checks = 0;
    const isOnline = () => {
      checks += 1;
      return checks === 1;
    };

    const outcome = await requestDigest('Текст встречи', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      isOnline,
      wait,
    });

    expect(outcome).toEqual({ ok: false, message: OFFLINE_MESSAGE });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(wait).not.toHaveBeenCalled();
  });

  it('ошибку сервера показывает текстом от сервера и не повторяет запрос', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: { code: 'LLM_FAILED', message: 'Сервис модели сейчас не отвечает. Попробуйте повторить через минуту.', retryable: true } }, 502),
    );
    const wait = vi.fn(instantWait);

    const outcome = await requestDigest('Текст встречи', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      isOnline: online,
      wait,
    });

    expect(outcome).toEqual({ ok: false, message: 'Сервис модели сейчас не отвечает. Попробуйте повторить через минуту.' });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(wait).not.toHaveBeenCalled();
  });

  it('ошибку прокси без JSON показывает общим сообщением «Сервер ответил ошибкой»', async () => {
    const fetchImpl = vi.fn(async () => new Response('<html>502 Bad Gateway</html>', { status: 502 }));

    const outcome = await requestDigest('Текст встречи', { fetchImpl: fetchImpl as unknown as typeof fetch, isOnline: online });

    expect(outcome).toEqual({ ok: false, message: SERVER_ERROR_MESSAGE });
  });

  it('таймаут показывает отдельное сообщение и не повторяет запрос', async () => {
    const fetchImpl = vi.fn(async () => {
      throw abortError();
    });
    const wait = vi.fn(instantWait);

    const outcome = await requestDigest('Текст встречи', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      isOnline: online,
      wait,
    });

    expect(outcome).toEqual({ ok: false, message: TIMEOUT_MESSAGE });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(wait).not.toHaveBeenCalled();
  });
});
