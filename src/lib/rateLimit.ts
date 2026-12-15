export interface RateLimitResult {
  allowed: boolean;
  retryAfterMs: number;
}

interface RateLimiterOptions {
  limit: number;
  windowMs: number;
  now?: () => number;
  maxKeys?: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const DEFAULT_MAX_KEYS = 10_000;

export function createRateLimiter({
  limit,
  windowMs,
  now = Date.now,
  maxKeys = DEFAULT_MAX_KEYS,
}: RateLimiterOptions): { check(key: string): RateLimitResult } {
  if (!Number.isInteger(limit) || limit <= 0) {
    throw new RangeError("Rate limit must be a positive integer.");
  }
  if (!Number.isFinite(windowMs) || windowMs <= 0) {
    throw new RangeError("Rate limit window must be positive.");
  }
  if (!Number.isInteger(maxKeys) || maxKeys <= 0) {
    throw new RangeError("Rate limiter key cap must be a positive integer.");
  }

  const entries = new Map<string, RateLimitEntry>();

  return {
    check(key: string): RateLimitResult {
      const currentTime = now();

      for (const [trackedKey, entry] of entries) {
        if (entry.resetAt <= currentTime) {
          entries.delete(trackedKey);
        }
      }

      let entry = entries.get(key);
      if (!entry) {
        if (entries.size >= maxKeys) {
          const oldestKey = entries.keys().next().value;
          if (oldestKey !== undefined) entries.delete(oldestKey);
        }

        entry = { count: 0, resetAt: currentTime + windowMs };
        entries.set(key, entry);
      }

      if (entry.count >= limit) {
        return {
          allowed: false,
          retryAfterMs: Math.max(0, entry.resetAt - currentTime),
        };
      }

      entry.count += 1;
      return { allowed: true, retryAfterMs: 0 };
    },
  };
}

export function clientIpFrom(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for");
  const firstForwardedIp = forwardedFor?.split(",", 1)[0]?.trim();

  return firstForwardedIp || headers.get("x-real-ip")?.trim() || "unknown";
}
