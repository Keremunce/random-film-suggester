import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildListView, countByStatus, countByType, filterByGenre, isListSort, searchByTitle } from "./listView";
import { makeItem } from "@/test/fixtures";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2025, 5, 15));
});
afterEach(() => {
  vi.useRealTimers();
});

const heat = makeItem({ title: "Heat", type: "movie", status: "watched", rating: 5, addedAt: "2024-01-01" });
const dark = makeItem({ title: "Dark", type: "tv", status: "watchlist", rating: 4, addedAt: "2024-03-01" });
const dune = makeItem({ title: "Dune: Part Three", type: "movie", status: "watchlist", releaseDate: "2026-12-18", addedAt: "2024-02-01" });
const items = [heat, dark, dune];

describe("list view", () => {
  it("searches titles case-insensitively and ignores surrounding whitespace", () => {
    expect(searchByTitle(items, "  DUNE ")).toEqual([dune]);
    expect(searchByTitle(items, "   ")).toEqual(items);
  });

  it("filters by genre using loaded genres and hides items with unknown genres", () => {
    const genres = { [heat.id]: ["Action", "Crime"], [dark.id]: ["Drama"] };
    expect(filterByGenre(items, "action", genres)).toEqual([heat]);
    expect(filterByGenre(items, "all", {})).toEqual(items);
  });

  it("applies filters, search and sort together", () => {
    const view = buildListView(items, {
      status: "watchlist",
      type: "all",
      query: "",
      genre: "all",
      genresByItemId: {},
      sortBy: "recent",
    });
    expect(view).toEqual([dark, dune]);

    const movies = buildListView(items, {
      status: "all",
      type: "movie",
      query: "",
      genre: "all",
      genresByItemId: {},
      sortBy: "rating-high",
    });
    expect(movies).toEqual([heat, dune]);
  });

  it("counts by status and by type within a status", () => {
    expect(countByStatus(items)).toEqual({ all: 3, watched: 1, watchlist: 2, upcoming: 1 });
    expect(countByType(items, "watchlist")).toEqual({ all: 2, movies: 1, series: 1 });
  });

  it("validates sort values", () => {
    expect(isListSort("rating-low")).toBe(true);
    expect(isListSort("bogus")).toBe(false);
  });
});
