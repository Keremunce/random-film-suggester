import { describe, expect, it } from "vitest";
import {
  buildDiscoverQuery,
  buildExploreSnapshot,
  DEFAULT_FILTERS,
  mergeResults,
  parseExploreSnapshot,
  toggleGenre,
  type MovieItem,
} from "./exploreState";

const movie = (tmdbId: number): MovieItem => ({
  tmdbId,
  type: "movie",
  title: `M${tmdbId}`,
  posterPath: null,
  releaseDate: null,
  voteAverage: null,
});

describe("buildDiscoverQuery", () => {
  it("includes only the filters that are set", () => {
    expect(buildDiscoverQuery(DEFAULT_FILTERS)).toBe("sort_by=popularity.desc");
    expect(
      buildDiscoverQuery({ selectedGenres: [28, 12], releaseYear: "2020", minVote: "7", sortBy: "vote_average.desc" }),
    ).toBe("with_genres=28%2C12&primary_release_year=2020&vote_average_gte=7&sort_by=vote_average.desc");
  });
});

describe("toggleGenre", () => {
  it("adds and removes genre ids", () => {
    expect(toggleGenre([1], 2)).toEqual([1, 2]);
    expect(toggleGenre([1, 2], 1)).toEqual([2]);
  });
});

describe("mergeResults", () => {
  it("appends new movies and skips duplicates", () => {
    expect(mergeResults([movie(1), movie(2)], [movie(2), movie(3)]).map((m) => m.tmdbId)).toEqual([1, 2, 3]);
  });
});

describe("explore snapshot", () => {
  const filters = { ...DEFAULT_FILTERS, selectedGenres: [28] };
  const query = buildDiscoverQuery(filters);
  const data = { query, results: [movie(1)], page: 2, totalPages: 9 };

  it("round-trips filters, results and scroll position", () => {
    const raw = JSON.stringify(buildExploreSnapshot(filters, data, 640));
    expect(parseExploreSnapshot(raw)).toEqual({ filters, scrollY: 640, data });
  });

  it("drops cached results that belong to other filters", () => {
    const stale = { ...data, query: "sort_by=vote_average.desc" };
    const snapshot = buildExploreSnapshot(filters, stale, 0);
    expect(snapshot.results).toEqual([]);
    expect(snapshot.page).toBe(0);
    expect(parseExploreSnapshot(JSON.stringify(snapshot))?.data).toBeNull();
  });

  it("rejects results whose page count is inconsistent", () => {
    const raw = JSON.stringify({ ...buildExploreSnapshot(filters, data, 0), totalPages: 1 });
    expect(parseExploreSnapshot(raw)?.data).toBeNull();
  });

  it.each([null, "", "{", "[]", '{"selectedGenres":["28"],"releaseYear":"","minVote":"","sortBy":"","scrollY":0}'])(
    "ignores malformed snapshot %p",
    (raw) => {
      expect(parseExploreSnapshot(raw)).toBeNull();
    },
  );
});
