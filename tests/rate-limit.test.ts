import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRateLimiter } from '@/lib/rate-limit';

describe('createRateLimiter', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('пропускает запросы в пределах лимита и блокирует лишние', () => {
    const allow = createRateLimiter(2, 60_000);
    expect(allow('1.2.3.4')).toBe(true);
    expect(allow('1.2.3.4')).toBe(true);
    expect(allow('1.2.3.4')).toBe(false);
  });

  it('считает каждый адрес отдельно', () => {
    const allow = createRateLimiter(1, 60_000);
    expect(allow('1.2.3.4')).toBe(true);
    expect(allow('5.6.7.8')).toBe(true);
  });

  it('открывает окно заново, когда время вышло', () => {
    const allow = createRateLimiter(1, 60_000);
    expect(allow('1.2.3.4')).toBe(true);
    expect(allow('1.2.3.4')).toBe(false);
    vi.advanceTimersByTime(60_001);
    expect(allow('1.2.3.4')).toBe(true);
  });
});
