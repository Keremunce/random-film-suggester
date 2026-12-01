import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadMediaItems, MEDIA_BACKUP_KEY, MEDIA_STORAGE_KEY, saveMediaItems } from "./mediaStorage";
import { makeItem, MemoryStorage } from "@/test/fixtures";

describe("watchlist persistence", () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("round-trips saved items", () => {
    const items = [makeItem(), makeItem({ type: "tv", status: "watched" })];
    saveMediaItems(storage, items);
    expect(loadMediaItems(storage)).toEqual(items);
  });

  it("returns an empty list when nothing is stored", () => {
    expect(loadMediaItems(storage)).toEqual([]);
    expect(storage.getItem(MEDIA_BACKUP_KEY)).toBeNull();
  });

  it("backs up unparsable data instead of losing it", () => {
    storage.setItem(MEDIA_STORAGE_KEY, "{not json");
    expect(loadMediaItems(storage)).toEqual([]);
    expect(storage.getItem(MEDIA_BACKUP_KEY)).toBe("{not json");
  });

  it("backs up data that is not an array", () => {
    storage.setItem(MEDIA_STORAGE_KEY, '{"items":[]}');
    expect(loadMediaItems(storage)).toEqual([]);
    expect(storage.getItem(MEDIA_BACKUP_KEY)).toBe('{"items":[]}');
  });

  it("keeps valid entries, skips invalid ones and backs up the original", () => {
    const valid = makeItem();
    const raw = JSON.stringify([valid, { id: "broken" }]);
    storage.setItem(MEDIA_STORAGE_KEY, raw);
    expect(loadMediaItems(storage)).toEqual([valid]);
    expect(storage.getItem(MEDIA_BACKUP_KEY)).toBe(raw);
  });

  it("normalizes legacy entries without watchedAt", () => {
    const { watchedAt: _omit, ...legacy } = makeItem();
    void _omit;
    storage.setItem(MEDIA_STORAGE_KEY, JSON.stringify([legacy]));
    expect(loadMediaItems(storage)[0].watchedAt).toBeNull();
  });

  it("survives storage that throws", () => {
    const broken = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(loadMediaItems(broken)).toEqual([]);
    expect(() => saveMediaItems(broken, [makeItem()])).not.toThrow();
  });
});
