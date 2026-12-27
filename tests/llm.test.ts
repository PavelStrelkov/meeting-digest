import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LlmError, displayModelName, readLlmConfig } from '@/lib/llm';
import { requestCompletion, type ChatMessage, type LlmConfig } from '@/lib/llm';

const CONFIG: LlmConfig = {
  baseUrl: 'https://example.test/v1',
  apiKey: 'secret',
  model: 'deepseek-chat',
  authScheme: 'Bearer',
  project: null,
  timeoutMs: 5000,
};

const MESSAGES: ChatMessage[] = [{ role: 'user', content: 'привет' }];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function okPayload(content: string) {
  return { model: 'deepseek-chat', choices: [{ message: { content } }] };
}

describe('requestCompletion', () => {
  it('отправляет сообщения в Chat Completions и возвращает текст ответа', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(okPayload('{"summary":"итог","tasks":[]}')));

    const result = await requestCompletion(MESSAGES, CONFIG, fetchImpl as unknown as typeof fetch);

    expect(result).toEqual({ content: '{"summary":"итог","tasks":[]}', model: 'deepseek-chat' });

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://example.test/v1/chat/completions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer secret');
    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({ model: 'deepseek-chat', temperature: 0 });
    expect(body.messages).toEqual(MESSAGES);
  });

  it('добавляет заголовок OpenAI-Project для Yandex AI Studio', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(okPayload('{}')));
    const yandex: LlmConfig = { ...CONFIG, authScheme: 'Api-Key', project: 'b1g-folder' };

    await requestCompletion(MESSAGES, yandex, fetchImpl as unknown as typeof fetch);

    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe('Api-Key secret');
    expect((init.headers as Record<string, string>)['OpenAI-Project']).toBe('b1g-folder');
  });

  it('превращает ответ 5xx в ошибку HTTP', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ error: 'перегрузка' }, 503));

    await expect(requestCompletion(MESSAGES, CONFIG, fetchImpl as unknown as typeof fetch)).rejects.toMatchObject({
      name: 'LlmError',
      kind: 'http',
    });
  });

  it('превращает пустой ответ модели в ошибку bad_body', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(okPayload('   ')));

    await expect(requestCompletion(MESSAGES, CONFIG, fetchImpl as unknown as typeof fetch)).rejects.toMatchObject({
      kind: 'bad_body',
    });
  });

  it('превращает обрыв связи в ошибку network', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('getaddrinfo ENOTFOUND example.test');
    });

    await expect(requestCompletion(MESSAGES, CONFIG, fetchImpl as unknown as typeof fetch)).rejects.toMatchObject({
      kind: 'network',
    });
  });

  it('прерывает запрос по таймауту', async () => {
    const fetchImpl = (_url: string, init: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => {
          const error = new Error('прервано');
          error.name = 'AbortError';
          reject(error);
        });
      });

    await expect(
      requestCompletion(MESSAGES, { ...CONFIG, timeoutMs: 20 }, fetchImpl as unknown as typeof fetch),
    ).rejects.toMatchObject({ kind: 'timeout' });
  });
});

describe('displayModelName', () => {
  it('достаёт короткое имя из пути Yandex', () => {
    expect(displayModelName('gpt://b1gbnco6ut0pkblskgop/deepseek-v4.1-flash/latest')).toBe('deepseek-v4.1-flash');
  });

  it('оставляет короткое имя как есть', () => {
    expect(displayModelName('deepseek-chat')).toBe('deepseek-chat');
  });
});

describe('readLlmConfig', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('подставляет DeepSeek по умолчанию', () => {
    delete process.env.LLM_BASE_URL;
    delete process.env.LLM_MODEL;
    process.env.LLM_API_KEY = 'ключ';

    expect(readLlmConfig()).toMatchObject({
      baseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat',
      authScheme: 'Bearer',
      timeoutMs: 45_000,
    });
  });

  it('убирает хвостовой слэш у адреса', () => {
    process.env.LLM_API_KEY = 'ключ';
    process.env.LLM_BASE_URL = 'https://ai.api.cloud.yandex.net/v1/';

    expect(readLlmConfig().baseUrl).toBe('https://ai.api.cloud.yandex.net/v1');
  });

  it('падает без ключа', () => {
    delete process.env.LLM_API_KEY;
    expect(() => readLlmConfig()).toThrow(LlmError);
  });
});
