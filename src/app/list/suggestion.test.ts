import { describe, expect, it } from "vitest";
import {
  canReroll,
  hoursUntilUnlock,
  isWithinLockWindow,
  ONE_DAY_MS,
  parseStoredSuggestion,
  pickRandom,
  serializeSuggestion,
  suggestionCandidates,
} from "./suggestion";
import { makeItem } from "@/test/fixtures";

const NOW = 1_750_000_000_000;

describe("stored suggestion", () => {
  it("round-trips through storage", () => {
    const s = { id: "a", at: NOW, rerollCount: 1 };
    expect(parseStoredSuggestion(serializeSuggestion(s))).toEqual(s);
  });

  it("defaults rerollCount for older records", () => {
    expect(parseStoredSuggestion(JSON.stringify({ id: "a", at: NOW }))).toEqual({ id: "a", at: NOW, rerollCount: 0 });
  });

  it.each([null, "", "{", "null", "[]", '{"id":"","at":1}', '{"id":"a","at":"1"}', '{"id":"a","at":0}'])(
    "treats %p as no suggestion",
    (raw) => {
      expect(parseStoredSuggestion(raw)).toBeNull();
    },
  );
});

describe("24h lock and reroll rules", () => {
  const fresh = { id: "a", at: NOW, rerollCount: 0 };

  it("locks for exactly one day", () => {
    expect(isWithinLockWindow(fresh, NOW + ONE_DAY_MS - 1)).toBe(true);
    expect(isWithinLockWindow(fresh, NOW + ONE_DAY_MS)).toBe(false);
  });

  it("reports hours until unlock, rounded up", () => {
    expect(hoursUntilUnlock(fresh, NOW)).toBe(24);
    expect(hoursUntilUnlock(fresh, NOW + 23.5 * 3_600_000)).toBe(1);
  });

  it("allows one reroll inside the window only", () => {
    expect(canReroll(fresh, NOW)).toBe(true);
    expect(canReroll({ ...fresh, rerollCount: 1 }, NOW)).toBe(false);
    expect(canReroll(fresh, NOW + ONE_DAY_MS)).toBe(false);
  });
});

describe("candidates", () => {
  it("only suggests unwatched movies, excluding the current pick", () => {
    const a = makeItem({ type: "movie", status: "watchlist" });
    const b = makeItem({ type: "movie", status: "watched" });
    const c = makeItem({ type: "tv", status: "watchlist" });
    const d = makeItem({ type: "movie", status: "watchlist" });
    expect(suggestionCandidates([a, b, c, d])).toEqual([a, d]);
    expect(suggestionCandidates([a, b, c, d], a.id)).toEqual([d]);
  });

  it("picks deterministically with an injected random source", () => {
    expect(pickRandom(["x", "y", "z"], () => 0.99)).toBe("z");
    expect(pickRandom(["x", "y", "z"], () => 0)).toBe("x");
    expect(pickRandom([], () => 0.5)).toBeNull();
  });
});
