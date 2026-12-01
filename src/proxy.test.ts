import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { API_RATE_LIMIT, config, proxy } from "./proxy";

const call = (ip: string) =>
  proxy(new NextRequest("http://localhost/api/trending", { headers: { "x-forwarded-for": ip } }));

describe("API rate limiting proxy", () => {
  it("only applies to /api routes", () => {
    expect(config.matcher).toBe("/api/:path*");
  });

  it("passes requests through with RateLimit headers", () => {
    const res = call("192.0.2.1");
    expect(res.status).toBe(200);
    expect(res.headers.get("RateLimit-Limit")).toBe(String(API_RATE_LIMIT.limit));
    expect(res.headers.get("RateLimit-Remaining")).toBe(String(API_RATE_LIMIT.limit - 1));
  });

  it("returns 429 with Retry-After once a client exceeds the limit", async () => {
    for (let i = 0; i < API_RATE_LIMIT.limit; i++) call("192.0.2.2");
    const res = call("192.0.2.2");
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(await res.json()).toEqual({ error: "Too many requests. Please slow down." });
    expect(call("192.0.2.3").status).toBe(200);
  });
});
