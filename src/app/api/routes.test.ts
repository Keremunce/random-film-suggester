import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as discover } from "./discover/route";
import { GET as search } from "./search/route";
import { GET as mediaDetail } from "./media-detail/[media_type]/[id]/route";
import { GET as media } from "./media/[id]/route";
import { GET as movieGenres } from "./movie-genres/route";
import { GET as trending } from "./trending/route";
import { GET as topRated } from "./top-rated/route";

const req = (path: string) => new NextRequest(new URL(path, "http://localhost"));
const params = <T,>(value: T) => ({ params: Promise.resolve(value) });
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

let fetchMock: ReturnType<typeof vi.fn>;
const upstreamUrl = (call = 0) => new URL(fetchMock.mock.calls[call][0] as string);

beforeEach(() => {
  vi.stubEnv("TMDB_API_KEY", "test-key");
  fetchMock = vi.fn().mockResolvedValue(json({ results: [] }));
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("path parameter validation (no upstream call on bad input)", () => {
  it.each(["abc", "..%2Faccount", "1?x=1", "0", "-5", "1.0"])("media-detail rejects id %s", async (id) => {
    const res = await mediaDetail(req(`/api/media-detail/movie/${id}`), params({ media_type: "movie", id }));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("media-detail rejects unknown media types", async () => {
    const res = await mediaDetail(req("/x"), params({ media_type: "person", id: "1" }));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("media requires a valid media_type and id", async () => {
    expect((await media(req("/api/media/1"), params({ id: "1" }))).status).toBe(400);
    expect((await media(req("/api/media/x?media_type=movie"), params({ id: "x" }))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("movie-genres drops invalid ids and caps the batch at 12", async () => {
    fetchMock.mockImplementation(async () => json({ id: 1, genres: [] }));
    const ids = ["abc", "../x", ...Array.from({ length: 20 }, (_, i) => String(i + 1))].join(",");
    await movieGenres(req(`/api/movie-genres?ids=${encodeURIComponent(ids)}`));
    expect(fetchMock).toHaveBeenCalledTimes(12);
    for (const [url] of fetchMock.mock.calls) {
      expect(new URL(url as string).pathname).toMatch(/^\/3\/movie\/\d+$/);
    }
  });
});

describe("/api/discover", () => {
  it.each([
    ["sort_by=evil", "sort_by"],
    ["with_genres=1%26api_key%3Dx", "with_genres"],
    ["primary_release_year=20x4", "primary_release_year"],
    ["vote_average_gte=11", "vote_average_gte"],
    ["vote_average_gte=abc", "vote_average_gte"],
  ])("rejects %s", async (query, field) => {
    const res = await discover(req(`/api/discover?${query}`));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain(field);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("forwards valid filters and normalizes results", async () => {
    fetchMock.mockResolvedValue(
      json({
        results: [{ id: 1, title: "A", poster_path: null, release_date: "2020-01-01", vote_average: 7 }],
        total_pages: 3,
      }),
    );
    const res = await discover(
      req("/api/discover?with_genres=28,12&primary_release_year=2020&vote_average_gte=7&sort_by=vote_average.desc&page=2"),
    );
    expect(await res.json()).toEqual({
      results: [{ tmdbId: 1, type: "movie", title: "A", posterPath: null, releaseDate: "2020-01-01", voteAverage: 7 }],
      total_pages: 3,
    });
    const url = upstreamUrl();
    expect(url.pathname).toBe("/3/discover/movie");
    expect(url.searchParams.get("with_genres")).toBe("28,12");
    expect(url.searchParams.get("vote_average.gte")).toBe("7");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("include_adult")).toBe("false");
  });
});

describe("/api/search", () => {
  it("returns no results for an empty query without calling TMDB", async () => {
    const res = await search(req("/api/search?q=%20%20"));
    expect(await res.json()).toEqual({ results: [] });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects overly long queries", async () => {
    const res = await search(req(`/api/search?q=${"a".repeat(201)}`));
    expect(res.status).toBe(400);
  });

  it("filters out people and normalizes movies and series", async () => {
    fetchMock.mockResolvedValue(
      json({
        results: [
          { id: 1, media_type: "movie", title: "M", poster_path: null, release_date: "2001-01-01" },
          { id: 2, media_type: "person", name: "P", poster_path: null },
          { id: 3, media_type: "tv", name: "S", poster_path: null, first_air_date: "" },
        ],
      }),
    );
    const { results } = await (await search(req("/api/search?q=x"))).json();
    expect(results.map((r: { type: string; title: string }) => `${r.type}:${r.title}`)).toEqual(["movie:M", "tv:S"]);
    expect(results[1].releaseDate).toBeNull();
  });
});

describe("upstream failures", () => {
  it("does not leak upstream error bodies", async () => {
    fetchMock.mockResolvedValue(new Response("Invalid API key: secret-detail", { status: 401 }));
    const res = await trending();
    expect(res.status).toBe(502);
    const body = JSON.stringify(await res.json());
    expect(body).not.toContain("secret-detail");
    expect(body).not.toContain("test-key");
  });

  it("passes through 404 for unknown media", async () => {
    fetchMock.mockResolvedValue(json({ status_message: "not found" }, 404));
    const res = await mediaDetail(req("/x"), params({ media_type: "tv", id: "999999" }));
    expect(res.status).toBe(404);
  });

  it("reports a 500 when the API key is not configured", async () => {
    vi.stubEnv("TMDB_API_KEY", "");
    const res = await topRated(req("/api/top-rated"));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Failed to fetch top rated" });
  });
});

describe("/api/media-detail", () => {
  it("fetches all sub-resources in a single TMDB request", async () => {
    fetchMock.mockResolvedValue(
      json({
        id: 1399,
        name: "GoT",
        poster_path: "/p.jpg",
        backdrop_path: null,
        first_air_date: "2011-04-17",
        overview: "o",
        episode_run_time: [],
        vote_average: 8.4,
        genres: [{ id: 1, name: "Drama" }],
        credits: { cast: Array.from({ length: 8 }, (_, i) => ({ id: i, name: `C${i}`, character: "x", profile_path: null })) },
        recommendations: { results: [{ id: 2, name: "HotD", poster_path: null, first_air_date: "2022-08-21", vote_average: 8 }] },
        "watch/providers": { results: { US: { flatrate: [{ provider_name: "Max", logo_path: "/l.png" }] } } },
        videos: {
          results: [
            { key: "teaser123", name: "Teaser", site: "YouTube", type: "Teaser" },
            { key: "javascript:alert(1)", name: "Bad", site: "YouTube", type: "Trailer", official: true },
            { key: "vimeo12345", name: "Vimeo", site: "Vimeo", type: "Trailer", official: true },
            { key: "trailer_OK1", name: "Official Trailer", site: "YouTube", type: "Trailer", official: true },
          ],
        },
      }),
    );
    const res = await mediaDetail(req("/x"), params({ media_type: "tv", id: "1399" }));
    const body = await res.json();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(upstreamUrl().searchParams.get("append_to_response")).toBe("credits,recommendations,watch/providers,videos");
    expect(body).toMatchObject({
      tmdbId: 1399,
      type: "tv",
      title: "GoT",
      releaseDate: "2011-04-17",
      runtime: null,
      providers: [{ name: "Max", logoPath: "/l.png" }],
      recommendations: [{ tmdbId: 2, type: "tv", title: "HotD", releaseDate: "2022-08-21" }],
    });
    expect(body.cast).toHaveLength(5);
    // Only a well-formed YouTube key is exposed; malformed and non-YouTube entries are ignored.
    expect(body.trailer).toEqual({ key: "trailer_OK1", name: "Official Trailer" });
  });
});
