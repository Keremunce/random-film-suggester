import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { movieReducer, type MovieState } from "./MovieContext";
import { makeItem } from "@/test/fixtures";

const NOW = "2025-06-01T12:00:00.000Z";
const state = (items = [makeItem()]): MovieState => ({ items, hydrated: true });

describe("movieReducer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(NOW));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("HYDRATE replaces items and marks the state hydrated", () => {
    const items = [makeItem()];
    const next = movieReducer({ items: [], hydrated: false }, { type: "HYDRATE", payload: items });
    expect(next).toEqual({ items, hydrated: true });
  });

  it("ADD_ITEM prepends and sets watchedAt only for watched items", () => {
    const base = state();
    const { watchedAt: _w, ...watched } = makeItem({ status: "watched", addedAt: NOW });
    const { watchedAt: _x, ...watchlist } = makeItem({ status: "watchlist" });
    void _w;
    void _x;
    const afterWatched = movieReducer(base, { type: "ADD_ITEM", payload: watched });
    expect(afterWatched.items[0]).toMatchObject({ id: watched.id, watchedAt: NOW });
    const afterWatchlist = movieReducer(base, { type: "ADD_ITEM", payload: watchlist });
    expect(afterWatchlist.items[0].watchedAt).toBeNull();
    expect(afterWatchlist.items).toHaveLength(2);
  });

  it("REMOVE_ITEM removes by id", () => {
    const keep = makeItem();
    const drop = makeItem();
    const next = movieReducer(state([keep, drop]), { type: "REMOVE_ITEM", payload: { id: drop.id } });
    expect(next.items).toEqual([keep]);
  });

  it("UPDATE_ITEM stamps watchedAt when an item becomes watched", () => {
    const item = makeItem({ status: "watchlist" });
    const next = movieReducer(state([item]), {
      type: "UPDATE_ITEM",
      payload: { ...item, status: "watched" },
    });
    expect(next.items[0].watchedAt).toBe(NOW);
  });

  it("UPDATE_ITEM keeps the original watchedAt for already-watched items", () => {
    const item = makeItem({ status: "watched", watchedAt: "2020-01-01T00:00:00.000Z" });
    const next = movieReducer(state([item]), {
      type: "UPDATE_ITEM",
      payload: { ...item, rating: 5 },
    });
    expect(next.items[0]).toMatchObject({ rating: 5, watchedAt: "2020-01-01T00:00:00.000Z" });
  });

  it("UPDATE_ITEM clears watchedAt when moved back to the watchlist", () => {
    const item = makeItem({ status: "watched", watchedAt: NOW });
    const next = movieReducer(state([item]), {
      type: "UPDATE_ITEM",
      payload: { ...item, status: "watchlist" },
    });
    expect(next.items[0].watchedAt).toBeNull();
  });

  it("SET_ITEMS keeps the hydrated flag", () => {
    expect(movieReducer(state(), { type: "SET_ITEMS", payload: [] })).toEqual({
      items: [],
      hydrated: true,
    });
  });
});
