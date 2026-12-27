/**
 * Модель ответила, но разобрать её ответ не получилось: не JSON, не по схеме
 * или пустое резюме. Это не ошибка сети — запрос к модели прошёл.
 */
export class ModelOutputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ModelOutputError';
  }
}
