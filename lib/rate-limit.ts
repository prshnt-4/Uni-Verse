import { env } from './env';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  timestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  rateLimitStore?: Map<string, BucketEntry>;
};

const store = globalForRateLimit.rateLimitStore ?? new Map<string, BucketEntry>();
if (process.env.NODE_ENV !== 'production') {
  globalForRateLimit.rateLimitStore = store;
}

/**
 * Sliding-window rate limiter. Uses in-memory sliding window locally;
 * designed with an async interface so an Upstash/Redis backend can plug in transparently.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const cutoff = now - windowMs;

  // Placeholder hook for external Redis REST / Upstash when REDIS_URL is configured
  void env.REDIS_URL;

  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);

  if (entry.timestamps.length >= limit) {
    const oldest = entry.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    store.set(key, entry);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  entry.timestamps.push(now);
  store.set(key, entry);

  // Periodic pruning when store grows
  if (store.size > 5000) {
    Array.from(store.entries()).forEach(([k, v]) => {
      const active = v.timestamps.filter((ts: number) => ts > cutoff);
      if (active.length === 0) store.delete(k);
    });
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - entry.timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitsForTests() {
  store.clear();
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return headers.get('x-real-ip') || '127.0.0.1';
}
