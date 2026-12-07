import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimitStore } from "@/lib/security/rate-limit";

describe("rate-limit", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("blocks requests exceeding limit and resets after window expires", () => {
    const t0 = 1_000_000;
    expect(checkRateLimit({ key: "k", limit: 2, windowMs: 10_000, now: t0 }).allowed).toBe(true);
    expect(checkRateLimit({ key: "k", limit: 2, windowMs: 10_000, now: t0 + 100 }).allowed).toBe(true);

    const blocked = checkRateLimit({ key: "k", limit: 2, windowMs: 10_000, now: t0 + 200 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(10);

    const reset = checkRateLimit({ key: "k", limit: 2, windowMs: 10_000, now: t0 + 10_001 });
    expect(reset.allowed).toBe(true);
  });
});
