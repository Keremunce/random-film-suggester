import type { MediaItem } from "@/app/context/MovieContext";

export const SUGGESTION_STORAGE_KEY = "myList:suggestedMovie";
export const ONE_DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_REROLLS = 1;

export type StoredSuggestion = {
  id: string;
  at: number;
  rerollCount: number;
};

export const parseStoredSuggestion = (raw: string | null): StoredSuggestion | null => {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const { id, at, rerollCount } = parsed as Record<string, unknown>;
    if (typeof id !== "string" || !id || typeof at !== "number" || !Number.isFinite(at) || at <= 0) {
      return null;
    }
    return { id, at, rerollCount: typeof rerollCount === "number" ? rerollCount : 0 };
  } catch {
    return null;
  }
};

export const serializeSuggestion = (suggestion: StoredSuggestion) => JSON.stringify(suggestion);

/** A pick stays locked for 24h after it was first made. */
export const isWithinLockWindow = (suggestion: StoredSuggestion, now: number) =>
  now - suggestion.at < ONE_DAY_MS;

export const hoursUntilUnlock = (suggestion: StoredSuggestion, now: number) =>
  Math.ceil((ONE_DAY_MS - (now - suggestion.at)) / 3_600_000);

export const canReroll = (suggestion: StoredSuggestion, now: number) =>
  isWithinLockWindow(suggestion, now) && suggestion.rerollCount < MAX_REROLLS;

export const suggestionCandidates = (items: MediaItem[], excludeId?: string) =>
  items.filter((item) => item.type === "movie" && item.status !== "watched" && item.id !== excludeId);

export const pickRandom = <T,>(candidates: T[], random: () => number = Math.random): T | null =>
  candidates.length === 0 ? null : candidates[Math.floor(random() * candidates.length)];
