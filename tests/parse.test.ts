import { describe, expect, it } from 'vitest';
import { ModelOutputError } from '@/lib/errors';
import { extractJsonObject, parseDigest } from '@/lib/parse';

const VALID = JSON.stringify({
  summary: 'Договорились выпустить первую версию в пятницу.',
  tasks: [
    { title: 'Подготовить макет', assignee: 'Аня', due: null },
    { title: 'Проверить форму', assignee: 'Борис', due: null },
  ],
});

describe('extractJsonObject', () => {
  it('читает чистый JSON', () => {
    expect(extractJsonObject('{"summary":"итог","tasks":[]}')).toEqual({ summary: 'итог', tasks: [] });
  });

  it('снимает markdown-обёртку ```json', () => {
    expect(extractJsonObject('```json\n{"summary":"итог","tasks":[]}\n```')).toEqual({ summary: 'итог', tasks: [] });
  });

  it('отбрасывает пояснения до и после JSON', () => {
    const raw = 'Вот результат разбора:\n{"summary":"итог","tasks":[]}\nНадеюсь, помог!';
    expect(extractJsonObject(raw)).toEqual({ summary: 'итог', tasks: [] });
  });

  it('падает, если JSON нет', () => {
    expect(() => extractJsonObject('К сожалению, не могу разобрать эту встречу.')).toThrow(ModelOutputError);
  });

  it('падает, если JSON битый', () => {
    expect(() => extractJsonObject('{"summary": "обрыв')).toThrow(ModelOutputError);
  });
});

describe('parseDigest', () => {
  it('возвращает резюме и задачи', () => {
    const digest = parseDigest(VALID);
    expect(digest.summary).toBe('Договорились выпустить первую версию в пятницу.');
    expect(digest.tasks).toEqual([
      { title: 'Подготовить макет', assignee: 'Аня', due: null },
      { title: 'Проверить форму', assignee: 'Борис', due: null },
    ]);
  });

  it('превращает «не указан» и пустые строки в null', () => {
    const raw = JSON.stringify({
      summary: 'Итог',
      tasks: [{ title: 'Сделать отчёт', assignee: 'не указан', due: '  ' }],
    });
    expect(parseDigest(raw).tasks).toEqual([{ title: 'Сделать отчёт', assignee: null, due: null }]);
  });

  it('выбрасывает задачи с пустым названием и склеивает повторы', () => {
    const raw = JSON.stringify({
      summary: 'Итог',
      tasks: [
        { title: '   ', assignee: 'Аня', due: null },
        { title: 'Подготовить макет', assignee: 'Аня', due: null },
        { title: 'подготовить макет ', assignee: 'аня', due: null },
      ],
    });
    expect(parseDigest(raw).tasks).toEqual([{ title: 'Подготовить макет', assignee: 'Аня', due: null }]);
  });

  it('считает отсутствующий список задач пустым', () => {
    expect(parseDigest('{"summary":"Просто поговорили"}').tasks).toEqual([]);
  });

  it('падает на пустом резюме', () => {
    expect(() => parseDigest('{"summary":"   ","tasks":[]}')).toThrow(ModelOutputError);
  });

  it('падает, если структура не по схеме', () => {
    expect(() => parseDigest('{"summary":"Итог","tasks":"нет"}')).toThrow(ModelOutputError);
  });
});
