import { describe, expect, it } from "vitest";
import { findLibraryItem, generateId, planMarkWatched, planWatchlistToggle } from "./mediaActions";
import { movieReducer } from "@/app/context/MovieContext";
import { makeItem } from "@/test/fixtures";

const media = { tmdbId: 27205, type: "movie" as const, title: "Inception", posterPath: null, releaseDate: "2010-07-15" };

const apply = (items: ReturnType<typeof makeItem>[], plan: ReturnType<typeof planWatchlistToggle>) =>
  plan.action ? movieReducer({ items, hydrated: true }, plan.action).items : items;

describe("findLibraryItem", () => {
  it("matches on both tmdbId and media type", () => {
    const tv = makeItem({ tmdbId: 27205, type: "tv" });
    expect(findLibraryItem([tv], media)).toBeUndefined();
    expect(findLibraryItem([tv], { tmdbId: 27205, type: "tv" })).toBe(tv);
  });
});

describe("planWatchlistToggle", () => {
  it("adds a new item to the watchlist", () => {
    const plan = planWatchlistToggle(undefined, media);
    const [added] = apply([], plan);
    expect(added).toMatchObject({ ...media, status: "watchlist", rating: null, watchedAt: null });
    expect(plan.toast.message).toBe("Added to Watchlist");
  });

  it("removes an item that is already on the watchlist", () => {
    const existing = makeItem({ ...media, status: "watchlist" });
    const plan = planWatchlistToggle(existing, media);
    expect(apply([existing], plan)).toEqual([]);
    expect(plan.toast.message).toBe("Removed from Watchlist");
  });

  it("moves a watched item back to the watchlist", () => {
    const existing = makeItem({ ...media, status: "watched" });
    const [updated] = apply([existing], planWatchlistToggle(existing, media));
    expect(updated.status).toBe("watchlist");
  });
});

describe("planMarkWatched", () => {
  it("adds a new watched item", () => {
    const [added] = apply([], planMarkWatched(undefined, media));
    expect(added.status).toBe("watched");
    expect(added.watchedAt).not.toBeNull();
  });

  it("warns without changing anything if already watched", () => {
    const existing = makeItem({ ...media, status: "watched" });
    const plan = planMarkWatched(existing, media);
    expect(plan.action).toBeNull();
    expect(plan.toast).toEqual({ message: "Already in your list", variant: "warning" });
  });

  it("promotes a watchlist item to watched", () => {
    const existing = makeItem({ ...media, status: "watchlist" });
    const [updated] = apply([existing], planMarkWatched(existing, media));
    expect(updated.status).toBe("watched");
  });
});

describe("generateId", () => {
  it("produces distinct ids", () => {
    expect(new Set(Array.from({ length: 100 }, generateId)).size).toBe(100);
  });
});
