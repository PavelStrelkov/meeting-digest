import { ModelOutputError } from './errors';
import type { RawDigest, RawDigestTask } from './schema';
import type { DigestTask, MeetingDigest } from './types';

/** Модель иногда пишет «нет», «не указан» или «null» вместо пустого значения. */
const EMPTY_MARKERS = new Set([
  '',
  'null',
  'undefined',
  'none',
  'нет',
  'не указан',
  'не указана',
  'не указано',
  'не назван',
  'не названа',
  'не названо',
  'не задан',
  'не задано',
  'без ответственного',
  '-',
  '—',
]);

const MAX_TASKS = 25;
const MAX_TITLE_CHARS = 300;
const MAX_SUMMARY_CHARS = 2000;

/** Приводит необязательное поле к строке или к `null`. */
export function cleanOptional(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return EMPTY_MARKERS.has(trimmed.toLowerCase()) ? null : trimmed;
}

/** Убирает лишние пробелы и обрезает слишком длинный текст. */
function tidy(value: string, maxChars: number): string {
  const collapsed = value.replace(/\s+/g, ' ').trim();
  return collapsed.length > maxChars ? `${collapsed.slice(0, maxChars - 1)}…` : collapsed;
}

function taskKey(task: DigestTask): string {
  return [task.title, task.assignee ?? '', task.due ?? ''].join('|').toLowerCase();
}

function normalizeTask(raw: RawDigestTask): DigestTask | null {
  const title = tidy(raw.title ?? '', MAX_TITLE_CHARS);
  if (!title) return null;
  return { title, assignee: cleanOptional(raw.assignee), due: cleanOptional(raw.due) };
}

/**
 * Приводит ответ модели к тому виду, который показываем пользователю:
 * пустые задачи выбрасываем, повторы склеиваем, «не указан» превращаем в `null`,
 * слишком длинный список обрезаем.
 */
export function normalizeDigest(raw: RawDigest): MeetingDigest {
  const summary = tidy(raw.summary ?? '', MAX_SUMMARY_CHARS);
  if (!summary) {
    throw new ModelOutputError('Модель вернула пустое резюме');
  }

  const seen = new Set<string>();
  const tasks: DigestTask[] = [];
  for (const rawTask of raw.tasks ?? []) {
    const task = normalizeTask(rawTask);
    if (!task) continue;
    const key = taskKey(task);
    if (seen.has(key)) continue;
    seen.add(key);
    tasks.push(task);
    if (tasks.length === MAX_TASKS) break;
  }

  return { summary, tasks };
}
