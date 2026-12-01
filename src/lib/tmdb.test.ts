import { beforeEach, describe, expect, it, vi } from "vitest";
import { isMediaType, isTmdbId, parsePage, tmdbErrorResponse, tmdbFetch, TmdbError } from "./tmdb";

describe("input guards", () => {
  it.each(["1", "27205", "9999999999"])("accepts id %s", (id) => {
    expect(isTmdbId(id)).toBe(true);
  });

  it.each(["0", "01", "-1", "1.5", "abc", "", "../account", "1?x=1", "1/credits", "12345678901", undefined, 5])(
    "rejects id %p",
    (id) => {
      expect(isTmdbId(id)).toBe(false);
    },
  );

  it("accepts only movie and tv media types", () => {
    expect(isMediaType("movie")).toBe(true);
    expect(isMediaType("tv")).toBe(true);
    expect(isMediaType("person")).toBe(false);
    expect(isMediaType(null)).toBe(false);
  });

  it.each([
    [null, "1"],
    ["3", "3"],
    ["0", "1"],
    ["-4", "1"],
    ["2.5", "1"],
    ["501", "1"],
    ["abc", "1"],
  ])("parsePage(%p) -> %s", (input, expected) => {
    expect(parsePage(input)).toBe(expected);
  });
});

describe("tmdbFetch", () => {
  beforeEach(() => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
  });

  it("builds the URL server-side and skips empty params", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: 1 })));
    vi.stubGlobal("fetch", fetchMock);

    await expect(tmdbFetch("/movie/1", { language: "en-US", empty: "", nil: null })).resolves.toEqual({ ok: 1 });

    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.origin + url.pathname).toBe("https://api.themoviedb.org/3/movie/1");
    expect(url.searchParams.get("api_key")).toBe("test-key");
    expect(url.searchParams.get("language")).toBe("en-US");
    expect(url.searchParams.has("empty")).toBe(false);
    expect(url.searchParams.has("nil")).toBe(false);
  });

  it("encodes parameter values so they cannot inject extra params", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    await tmdbFetch("/search/multi", { query: "a&api_key=evil" });
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.searchParams.getAll("api_key")).toEqual(["test-key"]);
    expect(url.searchParams.get("query")).toBe("a&api_key=evil");
  });

  it("throws TmdbError with the upstream status and without the body", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("secret upstream body", { status: 401 })));
    const err = await tmdbFetch("/movie/1").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(TmdbError);
    expect((err as TmdbError).status).toBe(401);
    expect((err as Error).message).not.toContain("secret");
  });

  it("fails clearly when the API key is missing", async () => {
    vi.stubEnv("TMDB_API_KEY", "");
    vi.stubGlobal("fetch", vi.fn());
    await expect(tmdbFetch("/movie/1")).rejects.toThrow("TMDB_API_KEY is not configured");
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("tmdbErrorResponse", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it.each([
    [new TmdbError("x", 404), 404],
    [new TmdbError("x", 401), 502],
    [new TmdbError("x", 500), 502],
    [Object.assign(new Error("t"), { name: "TimeoutError" }), 504],
    [new Error("TMDB_API_KEY is not configured"), 500],
  ])("maps %s to HTTP %i with a generic body", async (err, status) => {
    const res = tmdbErrorResponse(err, "Failed to do thing");
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ error: "Failed to do thing" });
  });
});
