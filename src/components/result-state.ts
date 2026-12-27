import type { MeetingDigest } from '@/lib/types';

/** Состояние правой панели: что сейчас показываем пользователю. */
export type ResultState =
  | { kind: 'idle' }
  | { kind: 'loading'; startedAt: number }
  | { kind: 'done'; digest: MeetingDigest; meta: { model: string; durationMs: number } }
  | { kind: 'error'; message: string };
