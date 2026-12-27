/** Простой ограничитель частоты запросов в памяти процесса. */
export type RateLimiter = (key: string) => boolean;

const MAX_TRACKED_KEYS = 5000;

/**
 * Возвращает функцию, которая отвечает `true`, пока с одного ключа
 * (обычно — IP-адреса клиента) не превышен лимит запросов за окно.
 */
export function createRateLimiter(limit: number, windowMs: number): RateLimiter {
  const hits = new Map<string, number[]>();

  return (key: string): boolean => {
    const now = Date.now();
    const fresh = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
    if (fresh.length >= limit) {
      hits.set(key, fresh);
      return false;
    }
    fresh.push(now);
    hits.set(key, fresh);

    if (hits.size > MAX_TRACKED_KEYS) {
      for (const [entryKey, times] of hits) {
        if (times.every((time) => now - time >= windowMs)) hits.delete(entryKey);
      }
    }
    return true;
  };
}
