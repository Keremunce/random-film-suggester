import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { config, groupFor, proxy, RATE_LIMIT_GROUPS } from "./proxy";

const call = (path: string, ip: string) =>
  proxy(new NextRequest(`http://localhost${path}`, { headers: { "x-forwarded-for": ip } }));

const limitOf = (name: string) => RATE_LIMIT_GROUPS.find((g) => g.name === name)!.limit;

describe("API rate limiting proxy", () => {
  it("only applies to /api routes", () => {
    expect(config.matcher).toBe("/api/:path*");
  });

  it("routes each endpoint to its group", () => {
    expect(groupFor("/api/search").name).toBe("search");
    expect(groupFor("/api/media/27205").name).toBe("media");
    expect(groupFor("/api/media-detail/movie/1").name).toBe("default");
    expect(groupFor("/api/movie-genres").name).toBe("movie-genres");
    expect(groupFor("/api/trending").name).toBe("default");
  });

  it("passes requests through with RateLimit headers", () => {
    const res = call("/api/trending", "192.0.2.1");
    expect(res.status).toBe(200);
    expect(res.headers.get("RateLimit-Limit")).toBe(String(limitOf("default")));
    expect(res.headers.get("RateLimit-Remaining")).toBe(String(limitOf("default") - 1));
  });

  it("returns 429 with Retry-After once a client exceeds a group's limit", async () => {
    for (let i = 0; i < limitOf("search"); i++) expect(call("/api/search?q=a", "192.0.2.2").status).toBe(200);
    const res = call("/api/search?q=a", "192.0.2.2");
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(await res.json()).toEqual({ error: "Too many requests. Please wait a moment and try again." });
  });

  it("keeps groups independent, so heavy searching doesn't block page loads", () => {
    for (let i = 0; i <= limitOf("search"); i++) call("/api/search?q=b", "192.0.2.3");
    expect(call("/api/search?q=b", "192.0.2.3").status).toBe(429);
    expect(call("/api/trending", "192.0.2.3").status).toBe(200);
    expect(call("/api/media/1?media_type=movie", "192.0.2.3").status).toBe(200);
  });

  it("tracks clients separately", () => {
    for (let i = 0; i <= limitOf("movie-genres"); i++) call("/api/movie-genres?ids=1", "192.0.2.4");
    expect(call("/api/movie-genres?ids=1", "192.0.2.4").status).toBe(429);
    expect(call("/api/movie-genres?ids=1", "192.0.2.5").status).toBe(200);
  });

  it("allows a realistic browsing session", () => {
    // Home page burst (~8), a detail page, and a large My List genre filter.
    const ip = "192.0.2.6";
    for (let i = 0; i < 10; i++) expect(call("/api/trending", ip).status).toBe(200);
    for (let i = 0; i < 250; i++) expect(call(`/api/media/${i + 1}?media_type=movie`, ip).status).toBe(200);
  });
});
