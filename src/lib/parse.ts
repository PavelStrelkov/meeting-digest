import { ModelOutputError } from './errors';
import { normalizeDigest } from './normalize';
import { digestSchema } from './schema';
import type { MeetingDigest } from './types';

/** Модели любят оборачивать JSON в ```json … ```. */
const CODE_FENCE = /^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/i;

/**
 * Достаёт JSON-объект из текста ответа модели: снимает markdown-обёртку
 * и отбрасывает пояснения до и после объекта.
 */
export function extractJsonObject(raw: string): unknown {
  const text = raw.trim();
  const fenced = CODE_FENCE.exec(text);
  const candidate = fenced ? fenced[1].trim() : text;

  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) {
    throw new ModelOutputError('В ответе модели нет JSON-объекта');
  }

  let value: unknown;
  try {
    value = JSON.parse(candidate.slice(start, end + 1));
  } catch {
    throw new ModelOutputError('Не получилось разобрать JSON из ответа модели');
  }

  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new ModelOutputError('Ответ модели — не JSON-объект');
  }
  return value;
}

/** Разбирает ответ модели и проверяет его по схеме. */
export function parseDigest(raw: string): MeetingDigest {
  const parsed = digestSchema.safeParse(extractJsonObject(raw));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path.join('.') || 'корень';
    throw new ModelOutputError(`Ответ модели не по схеме: поле «${field}» — ${issue?.message ?? 'ошибка'}`);
  }
  return normalizeDigest(parsed.data);
}
