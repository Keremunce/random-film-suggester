import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { filterUtils } from "./filters";
import { isReleasedThisYear, isUpcomingMovie } from "./dateFilters";
import {
  sortByOldestAdded,
  sortByRatingHigh,
  sortByRatingLow,
  sortByRecentlyAdded,
  sortByReleaseNewest,
  sortByReleaseOldest,
} from "./sortMovies";
import { makeItem } from "@/test/fixtures";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2025, 5, 15, 12));
});
afterEach(() => {
  vi.useRealTimers();
});

describe("date filters", () => {
  it("detects upcoming releases by local day", () => {
    expect(isUpcomingMovie("2025-06-16")).toBe(true);
    expect(isUpcomingMovie("2025-06-14")).toBe(false);
    expect(isUpcomingMovie(null)).toBe(false);
    expect(isUpcomingMovie("not a date")).toBe(false);
  });

  it("detects releases in the current year", () => {
    expect(isReleasedThisYear("2025-01-02")).toBe(true);
    expect(isReleasedThisYear("2024-12-30")).toBe(false);
  });
});

describe("filterUtils.filter", () => {
  const watchedMovie = makeItem({ status: "watched", type: "movie" });
  const watchlistTv = makeItem({ status: "watchlist", type: "tv" });
  const upcoming = makeItem({ status: "watchlist", releaseDate: "2026-01-01" });
  const all = [watchedMovie, watchlistTv, upcoming];

  it("filters by status and type", () => {
    expect(filterUtils.filter(all, "watched")).toEqual([watchedMovie]);
    expect(filterUtils.filter(all, "all", "tv")).toEqual([watchlistTv]);
    expect(filterUtils.filter(all, "upcoming")).toEqual([upcoming]);
    expect(filterUtils.filter(all)).toEqual(all);
  });
});

describe("sorting", () => {
  const a = makeItem({ addedAt: "2024-01-01", releaseDate: "2000-01-01", rating: 3 });
  const b = makeItem({ addedAt: "2024-03-01", releaseDate: null, rating: null });
  const c = makeItem({ addedAt: "2024-02-01", releaseDate: "2010-01-01", rating: 5 });
  const items = [a, b, c];

  it("sorts by added date", () => {
    expect(sortByRecentlyAdded(items)).toEqual([b, c, a]);
    expect(sortByOldestAdded(items)).toEqual([a, c, b]);
  });

  it("sorts by release date with unknown dates last", () => {
    expect(sortByReleaseNewest(items)).toEqual([c, a, b]);
    expect(sortByReleaseOldest(items)).toEqual([a, c, b]);
  });

  it("sorts by rating with unrated last", () => {
    expect(sortByRatingHigh(items)).toEqual([c, a, b]);
    expect(sortByRatingLow(items)).toEqual([a, c, b]);
  });

  it("does not mutate the input", () => {
    const copy = [...items];
    sortByRatingHigh(items);
    expect(items).toEqual(copy);
  });
});
