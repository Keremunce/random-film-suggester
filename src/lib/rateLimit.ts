/**
 * Fixed-window, in-memory rate limiter.
 *
 * Scope: state lives in the server process. On a single `next start` server it
 * is exact; on serverless/multi-instance hosting (e.g. Vercel) each instance
 * counts separately, so it is a best-effort abuse brake, not a global quota.
 * A shared store (Redis/Upstash) or the platform firewall is needed for that.
 */
export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Epoch ms when the current window resets. */
  resetAt: number;
};

export type RateLimiter = (key: string) => RateLimitResult;

export function createRateLimiter({
  limit,
  windowMs,
  maxKeys = 10_000,
  now = Date.now,
}: {
  limit: number;
  windowMs: number;
  maxKeys?: number;
  now?: () => number;
}): RateLimiter {
  const windows = new Map<string, { count: number; resetAt: number }>();

  const sweep = (time: number) => {
    for (const [key, entry] of windows) {
      if (entry.resetAt <= time) windows.delete(key);
    }
    // Still too many distinct clients: drop the oldest entries (Map keeps insertion order).
    while (windows.size >= maxKeys) {
      const oldest = windows.keys().next().value;
      if (oldest === undefined) break;
      windows.delete(oldest);
    }
  };

  return (key) => {
    const time = now();
    let entry = windows.get(key);
    if (!entry || entry.resetAt <= time) {
      if (!entry && windows.size >= maxKeys) sweep(time);
      entry = { count: 0, resetAt: time + windowMs };
      windows.set(key, entry);
    }
    entry.count += 1;
    return {
      allowed: entry.count <= limit,
      limit,
      remaining: Math.max(0, limit - entry.count),
      resetAt: entry.resetAt,
    };
  };
}

/**
 * Best-effort client identifier. Behind Vercel or another trusted proxy the
 * first X-Forwarded-For entry is the client; without one it can be spoofed,
 * which only lets a caller spread its own requests across buckets.
 */
export const clientKey = (headers: Headers) =>
  headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip")?.trim() || "unknown";
