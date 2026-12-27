import { NextResponse } from 'next/server';
import { z } from 'zod';
import { summarizeMeeting } from '@/lib/digest';
import { ModelOutputError } from '@/lib/errors';
import { LlmError, displayModelName, readLlmConfig, requestCompletion } from '@/lib/llm';
import { MAX_TEXT_CHARS, RATE_LIMIT_REQUESTS, RATE_LIMIT_WINDOW_MS } from '@/lib/limits';
import { createRateLimiter } from '@/lib/rate-limit';
import type { SummarizeFailure, SummarizeSuccess } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const allowRequest = createRateLimiter(RATE_LIMIT_REQUESTS, RATE_LIMIT_WINDOW_MS);
const requestSchema = z.object({ text: z.string() });

function failure(status: number, code: string, message: string, retryable: boolean): NextResponse<SummarizeFailure> {
  return NextResponse.json({ error: { code, message, retryable } }, { status });
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip')?.trim() || 'unknown';
}

function badRequest(message: string): NextResponse<SummarizeFailure> {
  return failure(400, 'INVALID_REQUEST', message, false);
}

function mappedError(error: unknown): NextResponse<SummarizeFailure> {
  if (error instanceof LlmError) {
    if (error.kind === 'timeout') {
      console.error('[summarize] timeout:', error.message);
      return failure(504, 'LLM_TIMEOUT', 'Модель не ответила вовремя. Нажмите «Повторить» — текст остался в поле.', true);
    }
    console.error('[summarize] LLM error:', error.message);
    return failure(502, 'LLM_FAILED', 'Сервис модели сейчас не отвечает. Попробуйте повторить через минуту.', true);
  }
  if (error instanceof ModelOutputError) {
    console.error('[summarize] model output:', error.message);
    return failure(
      502,
      'MODEL_OUTPUT_INVALID',
      'Модель ответила в неожиданном формате. Нажмите «Повторить» — обычно со второй попытки получается.',
      true,
    );
  }
  console.error('[summarize] unexpected error:', error);
  return failure(500, 'INTERNAL', 'Что-то сломалось на сервере. Нажмите «Повторить».', true);
}

/**
 * `POST /api/summarize`
 *
 * Тело: `{ "text": "расшифровка встречи" }`.
 * Ответ: `{ summary, tasks, meta: { model, durationMs } }` или `{ error: { code, message, retryable } }`.
 */
export async function POST(request: Request): Promise<NextResponse<SummarizeSuccess | SummarizeFailure>> {
  if (!allowRequest(clientKey(request))) {
    return failure(429, 'RATE_LIMITED', 'Слишком много запросов подряд. Подождите несколько минут и попробуйте снова.', true);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest('Не получилось прочитать запрос.');
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return badRequest('Не получилось прочитать запрос.');

  const text = parsed.data.text.trim();
  if (!text) return failure(400, 'EMPTY_TEXT', 'Введите текст встречи — хотя бы одно предложение.', false);
  if (text.length > MAX_TEXT_CHARS) {
    const limit = MAX_TEXT_CHARS.toLocaleString('ru-RU');
    return failure(400, 'TEXT_TOO_LONG', `Текст длиннее ${limit} знаков. Разбейте встречу на части и разберите по очереди.`, false);
  }

  try {
    const config = readLlmConfig();
    const result = await summarizeMeeting(text, (messages) => requestCompletion(messages, config));
    return NextResponse.json({
      ...result.digest,
      meta: { model: displayModelName(result.model), durationMs: result.durationMs },
    });
  } catch (error) {
    return mappedError(error);
  }
}
