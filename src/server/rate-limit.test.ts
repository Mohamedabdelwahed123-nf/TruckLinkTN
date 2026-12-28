import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
  it("blocks after the limit and opens again once the window has passed", () => {
    let now = 0;
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000, now: () => now });
    limiter.record("a");
    expect(limiter.isBlocked("a")).toBe(false);
    limiter.record("a");
    expect(limiter.isBlocked("a")).toBe(true);
    expect(limiter.isBlocked("b")).toBe(false);
    now = 1001;
    expect(limiter.isBlocked("a")).toBe(false);
  });

  it("forgets a key on reset", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000 });
    limiter.record("a");
    limiter.reset("a");
    expect(limiter.isBlocked("a")).toBe(false);
  });

  it("does not grow for ever", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, maxKeys: 3 });
    for (const key of ["a", "b", "c", "d"]) limiter.record(key);
    expect(limiter.isBlocked("a")).toBe(false);
    expect(limiter.isBlocked("d")).toBe(true);
  });
});
