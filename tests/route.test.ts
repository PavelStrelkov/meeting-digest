import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SummarizeFailure, SummarizeSuccess } from '@/lib/types';

vi.mock('@/lib/llm', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/llm')>();
  return { ...actual, requestCompletion: vi.fn() };
});

import { POST } from '@/app/api/summarize/route';
import { LlmError, requestCompletion } from '@/lib/llm';
import { MAX_TEXT_CHARS } from '@/lib/limits';

const mockComplete = vi.mocked(requestCompletion);

const VALID_ANSWER = JSON.stringify({
  summary: 'Договорились выпустить первую версию в пятницу.',
  tasks: [
    { title: 'Подготовить макет', assignee: 'Аня', due: null },
    { title: 'Проверить форму', assignee: 'Борис', due: null },
  ],
});

let ipCounter = 0;

function post(body: unknown, ip = `10.0.0.${++ipCounter}`): Promise<Response> {
  return POST(
    new Request('http://localhost/api/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  process.env.LLM_API_KEY = 'тестовый-ключ';
  process.env.LLM_BASE_URL = 'https://example.test/v1';
  process.env.LLM_MODEL = 'gpt://folder/deepseek-v4.1-flash/latest';
  mockComplete.mockReset();
  mockComplete.mockResolvedValue({ content: VALID_ANSWER, model: 'gpt://folder/deepseek-v4.1-flash/latest' });
});

describe('POST /api/summarize', () => {
  it('возвращает резюме, задачи и мета-данные', async () => {
    const response = await post({ text: '  Договорились выпустить первую версию в пятницу.  ' });
    const payload = (await response.json()) as SummarizeSuccess;

    expect(response.status).toBe(200);
    expect(payload.summary).toBe('Договорились выпустить первую версию в пятницу.');
    expect(payload.tasks).toEqual([
      { title: 'Подготовить макет', assignee: 'Аня', due: null },
      { title: 'Проверить форму', assignee: 'Борис', due: null },
    ]);
    expect(payload.meta.model).toBe('deepseek-v4.1-flash');
    expect(payload.meta.durationMs).toBeGreaterThanOrEqual(0);
    expect(mockComplete).toHaveBeenCalledTimes(1);
  });

  it('отбивает пустой текст и не зовёт модель', async () => {
    const response = await post({ text: '   \n  ' });
    const payload = (await response.json()) as SummarizeFailure;

    expect(response.status).toBe(400);
    expect(payload.error.code).toBe('EMPTY_TEXT');
    expect(payload.error.retryable).toBe(false);
    expect(mockComplete).not.toHaveBeenCalled();
  });

  it('отбивает текст длиннее лимита', async () => {
    const response = await post({ text: 'а'.repeat(MAX_TEXT_CHARS + 1) });
    const payload = (await response.json()) as SummarizeFailure;

    expect(response.status).toBe(400);
    expect(payload.error.code).toBe('TEXT_TOO_LONG');
    expect(mockComplete).not.toHaveBeenCalled();
  });

  it('отбивает запрос без поля text', async () => {
    const response = await post({ transcript: 'текст' });
    expect(response.status).toBe(400);
    expect(mockComplete).not.toHaveBeenCalled();
  });

  it('отвечает 504, если модель не уложилась в таймаут', async () => {
    mockComplete.mockRejectedValue(new LlmError('timeout', 'Модель не ответила за 45 с'));
    const response = await post({ text: 'Текст встречи' });
    const payload = (await response.json()) as SummarizeFailure;

    expect(response.status).toBe(504);
    expect(payload.error).toMatchObject({ code: 'LLM_TIMEOUT', retryable: true });
  });

  it('отвечает 502, если сервис модели ответил ошибкой', async () => {
    mockComplete.mockRejectedValue(new LlmError('http', 'API модели ответил 503'));
    const response = await post({ text: 'Текст встречи' });
    const payload = (await response.json()) as SummarizeFailure;

    expect(response.status).toBe(502);
    expect(payload.error).toMatchObject({ code: 'LLM_FAILED', retryable: true });
  });

  it('отвечает 502, если модель дважды ответила не по схеме', async () => {
    mockComplete.mockResolvedValue({ content: 'Извините, не могу помочь.', model: 'deepseek-chat' });
    const response = await post({ text: 'Текст встречи' });
    const payload = (await response.json()) as SummarizeFailure;

    expect(response.status).toBe(502);
    expect(payload.error).toMatchObject({ code: 'MODEL_OUTPUT_INVALID', retryable: true });
    expect(mockComplete).toHaveBeenCalledTimes(2);
  });

  it('ограничивает частоту запросов с одного адреса', async () => {
    const ip = '10.9.9.9';
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await post({ text: 'Текст встречи' }, ip);
      expect(response.status).toBe(200);
    }

    const blocked = await post({ text: 'Текст встречи' }, ip);
    const payload = (await blocked.json()) as SummarizeFailure;

    expect(blocked.status).toBe(429);
    expect(payload.error.code).toBe('RATE_LIMITED');
  });
});
