/**
 * Minimal in-memory fixed-window rate limiter for AI routes (SPEC §8.3: protect credits).
 * Per server instance only — on serverless each instance has its own counter, so this is a
 * guardrail against casual abuse, not a hard quota. Move to a shared store if abuse appears.
 */
export interface RateLimiter {
  /** Record a hit for `key`; returns false when the limit for the current window is exceeded. */
  check(key: string, now?: number): boolean;
}

export function createRateLimiter(options: { limit: number; windowMs: number }): RateLimiter {
  const windows = new Map<string, { windowStart: number; count: number }>();
  return {
    check(key, now = Date.now()) {
      const entry = windows.get(key);
      if (!entry || now - entry.windowStart >= options.windowMs) {
        windows.set(key, { windowStart: now, count: 1 });
        return true;
      }
      entry.count += 1;
      return entry.count <= options.limit;
    },
  };
}

/** 20 identifications per hour per client (SPEC §8.3). */
export const identifyRateLimiter = createRateLimiter({ limit: 20, windowMs: 60 * 60 * 1000 });
