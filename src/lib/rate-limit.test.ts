import { describe, expect, it } from "vitest";

import { createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
  it("allows up to the limit per window, then blocks, then resets", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(limiter.check("a", 0)).toBe(true);
    expect(limiter.check("a", 100)).toBe(true);
    expect(limiter.check("a", 200)).toBe(false);
    expect(limiter.check("b", 200)).toBe(true);
    expect(limiter.check("a", 1001)).toBe(true);
  });
});
