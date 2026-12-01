import { describe, expect, it } from "vitest";
import { clientKey, createRateLimiter } from "./rateLimit";

describe("createRateLimiter", () => {
  it("allows up to the limit per window, then blocks", () => {
    let time = 1_000;
    const limit = createRateLimiter({ limit: 3, windowMs: 60_000, now: () => time });
    expect([1, 2, 3].map(() => limit("a").allowed)).toEqual([true, true, true]);
    const blocked = limit("a");
    expect(blocked).toMatchObject({ allowed: false, remaining: 0, resetAt: 61_000 });

    time = 61_000;
    expect(limit("a")).toMatchObject({ allowed: true, remaining: 2 });
  });

  it("tracks clients independently", () => {
    const limit = createRateLimiter({ limit: 1, windowMs: 1_000, now: () => 0 });
    expect(limit("a").allowed).toBe(true);
    expect(limit("b").allowed).toBe(true);
    expect(limit("a").allowed).toBe(false);
  });

  it("bounds memory by evicting expired, then oldest, keys", () => {
    let time = 0;
    const limit = createRateLimiter({ limit: 1, windowMs: 10, maxKeys: 2, now: () => time });
    limit("a");
    limit("b");
    limit("c"); // evicts "a" (oldest)
    expect(limit("a").allowed).toBe(true); // fresh window: "a" was forgotten
    time = 100;
    expect(limit("b").allowed).toBe(true); // window expired
  });
});

describe("clientKey", () => {
  it("prefers the first X-Forwarded-For hop", () => {
    expect(clientKey(new Headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }))).toBe("203.0.113.5");
  });

  it("falls back to X-Real-IP, then a shared bucket", () => {
    expect(clientKey(new Headers({ "x-real-ip": "198.51.100.7" }))).toBe("198.51.100.7");
    expect(clientKey(new Headers())).toBe("unknown");
  });
});
