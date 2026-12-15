import { describe, expect, it } from "vitest";

import { clientIpFrom, createRateLimiter } from "@/lib/rateLimit";

describe("createRateLimiter", () => {
  it("denies checks after the limit is reached", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1_000, now: () => 100 });

    expect(limiter.check("client")).toEqual({ allowed: true, retryAfterMs: 0 });
    expect(limiter.check("client")).toEqual({ allowed: true, retryAfterMs: 0 });
    expect(limiter.check("client")).toEqual({ allowed: false, retryAfterMs: 1_000 });
  });

  it("resets a key after its window expires", () => {
    let currentTime = 0;
    const limiter = createRateLimiter({
      limit: 1,
      windowMs: 1_000,
      now: () => currentTime,
    });

    expect(limiter.check("client").allowed).toBe(true);
    expect(limiter.check("client").allowed).toBe(false);
    currentTime = 1_000;
    expect(limiter.check("client")).toEqual({ allowed: true, retryAfterMs: 0 });
  });

  it("tracks keys independently", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000 });

    expect(limiter.check("first").allowed).toBe(true);
    expect(limiter.check("first").allowed).toBe(false);
    expect(limiter.check("second").allowed).toBe(true);
  });

  it("evicts the oldest key when the key cap is reached", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 10_000, maxKeys: 2 });

    expect(limiter.check("oldest").allowed).toBe(true);
    expect(limiter.check("newer").allowed).toBe(true);
    expect(limiter.check("newest").allowed).toBe(true);
    expect(limiter.check("oldest").allowed).toBe(true);
  });
});

describe("clientIpFrom", () => {
  it("uses the first forwarded address", () => {
    const headers = new Headers({
      "x-forwarded-for": " 203.0.113.10, 198.51.100.2 ",
      "x-real-ip": "192.0.2.1",
    });

    expect(clientIpFrom(headers)).toBe("203.0.113.10");
  });

  it("falls back to the real IP and then unknown", () => {
    expect(clientIpFrom(new Headers({ "x-real-ip": " 192.0.2.1 " }))).toBe(
      "192.0.2.1",
    );
    expect(clientIpFrom(new Headers())).toBe("unknown");
  });
});
