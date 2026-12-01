import { describe, expect, it } from "vitest";
import { isMediaItem, normalizeMediaItem } from "./mediaItem";
import { makeItem } from "@/test/fixtures";

describe("isMediaItem", () => {
  const good = makeItem({ status: "watched", rating: 4, watchedAt: "2024-02-01T00:00:00Z" });

  it("accepts a complete item", () => {
    expect(isMediaItem(good)).toBe(true);
  });

  it("accepts optional fields that are missing", () => {
    expect(isMediaItem({ ...good, watchedAt: undefined, posterPath: undefined })).toBe(true);
  });

  it.each([
    ["unknown media type", { type: "person" }],
    ["string tmdbId", { tmdbId: "27205" }],
    ["negative tmdbId", { tmdbId: -1 }],
    ["fractional tmdbId", { tmdbId: 1.5 }],
    ["non-string posterPath", { posterPath: 5 }],
    ["unknown status", { status: "dropped" }],
    ["non-numeric rating", { rating: "5" }],
    ["infinite rating", { rating: Infinity }],
    ["missing id", { id: undefined }],
    ["missing title", { title: undefined }],
  ])("rejects %s", (_label, patch) => {
    expect(isMediaItem({ ...good, ...patch })).toBe(false);
  });

  it.each([null, undefined, "x", 42, []])("rejects non-object %p", (value) => {
    expect(isMediaItem(value)).toBe(false);
  });
});

describe("normalizeMediaItem", () => {
  it("fills optional fields and drops unknown keys", () => {
    const item = { ...makeItem(), watchedAt: undefined, extra: "x" } as unknown as Parameters<
      typeof normalizeMediaItem
    >[0];
    const normalized = normalizeMediaItem(item);
    expect(normalized.watchedAt).toBeNull();
    expect("extra" in normalized).toBe(false);
  });

  it("fills a missing addedAt with a timestamp", () => {
    const item = { ...makeItem(), addedAt: undefined } as unknown as Parameters<
      typeof normalizeMediaItem
    >[0];
    expect(Number.isNaN(Date.parse(normalizeMediaItem(item).addedAt))).toBe(false);
  });
});
