import { beforeEach, describe, expect, it } from 'vitest';
import { checkRateLimit, resetRateLimitsForTests } from '@/lib/rate-limit';

describe('lib/rate-limit', () => {
  beforeEach(() => {
    resetRateLimitsForTests();
  });

  it('enforces sliding window threshold and resets per key', async () => {
    const r1 = await checkRateLimit('login:1.2.3.4', 2, 60);
    const r2 = await checkRateLimit('login:1.2.3.4', 2, 60);
    const r3 = await checkRateLimit('login:1.2.3.4', 2, 60);

    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(1);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);
    expect(r3.allowed).toBe(false);
    expect(r3.retryAfterSeconds).toBeGreaterThan(0);
  });
});
