import { ModelOutputError } from './errors';
import { buildDigestMessages, buildRepairInstruction } from './prompt';
import { parseDigest } from './parse';
import type { ChatMessage, LlmCompletion } from './llm';
import type { MeetingDigest } from './types';

/** Один запрос к модели. Вынесен в зависимость, чтобы логику можно было тестировать без сети. */
export type Complete = (messages: ChatMessage[]) => Promise<LlmCompletion>;

export type SummarizeResult = {
  digest: MeetingDigest;
  model: string;
  durationMs: number;
};

/** Сколько символов прошлого ответа показываем модели при починке. */
const MAX_REPAIR_CONTEXT_CHARS = 4000;

/**
 * Просит модель разобрать встречу. Если ответ не разобрался по схеме —
 * один раз просит модель исправить саму себя. Если и это не помогло,
 * пробрасывает `ModelOutputError`.
 */
export async function summarizeMeeting(transcript: string, complete: Complete): Promise<SummarizeResult> {
  const startedAt = Date.now();
  const messages = buildDigestMessages(transcript);
  const first = await complete(messages);

  try {
    return { digest: parseDigest(first.content), model: first.model, durationMs: Date.now() - startedAt };
  } catch (error) {
    if (!(error instanceof ModelOutputError)) throw error;

    const repaired = await complete([
      ...messages,
      { role: 'assistant', content: first.content.slice(0, MAX_REPAIR_CONTEXT_CHARS) },
      { role: 'user', content: buildRepairInstruction(error.message) },
    ]);
    return { digest: parseDigest(repaired.content), model: repaired.model, durationMs: Date.now() - startedAt };
  }
}
