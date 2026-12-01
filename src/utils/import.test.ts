import { describe, expect, it } from "vitest";
import { importUtils, parseMediaItemsJson, selectNewImportedItems } from "./import";
import { buildJson } from "./export";
import { makeItem } from "@/test/fixtures";

describe("parseMediaItemsJson", () => {
  it("accepts an export produced by buildJson", () => {
    const items = [makeItem(), makeItem({ type: "tv", status: "watched" })];
    expect(parseMediaItemsJson(buildJson(items))).toEqual(items);
  });

  it("rejects invalid JSON", () => {
    expect(() => parseMediaItemsJson("{")).toThrow("Failed to parse JSON");
  });

  it("rejects non-array JSON", () => {
    expect(() => parseMediaItemsJson('{"a":1}')).toThrow("expected array");
  });

  it("rejects the whole file if any item is invalid", () => {
    const content = JSON.stringify([makeItem(), { ...makeItem(), type: "person" }]);
    expect(() => parseMediaItemsJson(content)).toThrow("missing required fields");
  });

  it("strips unknown properties from imported items", () => {
    const content = JSON.stringify([{ ...makeItem(), __proto__: { polluted: true }, extra: 1 }]);
    const [item] = parseMediaItemsJson(content);
    expect("extra" in item).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe("importUtils.fromJSON", () => {
  it("reads a File", async () => {
    const items = [makeItem()];
    const file = new File([buildJson(items)], "backup.json", { type: "application/json" });
    await expect(importUtils.fromJSON(file)).resolves.toEqual(items);
  });
});

describe("selectNewImportedItems", () => {
  it("skips items already in the library by type + tmdbId", () => {
    const existing = [makeItem({ tmdbId: 1, type: "movie" })];
    const imported = [
      makeItem({ tmdbId: 1, type: "movie" }),
      makeItem({ tmdbId: 1, type: "tv" }),
    ];
    const { newItems, skipped } = selectNewImportedItems(existing, imported);
    expect(newItems.map((i) => i.type)).toEqual(["tv"]);
    expect(skipped).toBe(1);
  });

  it("collapses duplicates inside the imported file", () => {
    const imported = [makeItem({ tmdbId: 7 }), makeItem({ tmdbId: 7 })];
    const { newItems, skipped } = selectNewImportedItems([], imported);
    expect(newItems).toHaveLength(1);
    expect(skipped).toBe(1);
  });
});
