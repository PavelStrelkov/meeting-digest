import { describe, expect, it, vi } from 'vitest';
import { summarizeMeeting, type Complete } from '@/lib/digest';
import { ModelOutputError } from '@/lib/errors';
import { LlmError } from '@/lib/llm';

const VALID_ANSWER = JSON.stringify({
  summary: 'Команда договорилась выпустить первую версию в пятницу.',
  tasks: [
    { title: 'Подготовить макет', assignee: 'Аня', due: null },
    { title: 'Проверить форму', assignee: 'Борис', due: null },
  ],
});

function completing(...answers: string[]): Complete {
  return vi.fn<Complete>().mockImplementation(async () => {
    const next = answers.shift();
    if (next === undefined) throw new Error('лишний вызов модели');
    return { content: next, model: 'deepseek-v4.1-flash' };
  });
}

describe('summarizeMeeting', () => {
  it('возвращает разобранный ответ и вызывает модель один раз', async () => {
    const complete = completing(VALID_ANSWER);
    const result = await summarizeMeeting('Договорились выпустить первую версию в пятницу.', complete);

    expect(result.digest.summary).toBe('Команда договорилась выпустить первую версию в пятницу.');
    expect(result.digest.tasks).toHaveLength(2);
    expect(result.digest.tasks[0]).toEqual({ title: 'Подготовить макет', assignee: 'Аня', due: null });
    expect(result.model).toBe('deepseek-v4.1-flash');
    expect(complete).toHaveBeenCalledTimes(1);
  });

  it('передаёт модели расшифровку в пользовательском сообщении', async () => {
    const complete = completing(VALID_ANSWER);
    await summarizeMeeting('Текст встречи', complete);

    const [messages] = vi.mocked(complete).mock.calls[0];
    expect(messages[0].role).toBe('system');
    expect(messages[1]).toEqual({ role: 'user', content: 'Расшифровка встречи:\n\nТекст встречи' });
  });

  it('просит модель исправиться, если первый ответ не JSON', async () => {
    const complete = completing('Извините, не могу помочь.', VALID_ANSWER);
    const result = await summarizeMeeting('Текст встречи', complete);

    expect(result.digest.tasks).toHaveLength(2);
    expect(complete).toHaveBeenCalledTimes(2);

    const [repairMessages] = vi.mocked(complete).mock.calls[1];
    const last = repairMessages[repairMessages.length - 1];
    expect(last.role).toBe('user');
    expect(last.content).toContain('не подошёл');
  });

  it('сдаётся, если и исправленный ответ не разобрался', async () => {
    const complete = completing('мусор', 'тоже мусор');
    await expect(summarizeMeeting('Текст встречи', complete)).rejects.toBeInstanceOf(ModelOutputError);
    expect(complete).toHaveBeenCalledTimes(2);
  });

  it('не пытается чинить ответ, если модель не ответила', async () => {
    const complete = vi.fn<Complete>().mockRejectedValue(new LlmError('timeout', 'Модель не ответила за 45 с'));
    await expect(summarizeMeeting('Текст встречи', complete)).rejects.toBeInstanceOf(LlmError);
    expect(complete).toHaveBeenCalledTimes(1);
  });
});
