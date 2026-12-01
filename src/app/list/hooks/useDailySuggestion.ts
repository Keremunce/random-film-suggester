"use client";

import { useState } from "react";
import type { MediaItem } from "@/app/context/MovieContext";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";
import { useNow } from "@/hooks/useNow";
import {
  canReroll,
  hoursUntilUnlock,
  isWithinLockWindow,
  parseStoredSuggestion,
  pickRandom,
  serializeSuggestion,
  SUGGESTION_STORAGE_KEY,
  suggestionCandidates,
} from "../suggestion";

/**
 * "Suggest Me": one random unwatched movie per 24h with a single reroll.
 * The pick lives in localStorage; everything shown is derived from it.
 */
export function useDailySuggestion(items: MediaItem[], onPicked: () => void) {
  const [raw, setRaw] = useLocalStorageValue(SUGGESTION_STORAGE_KEY);
  const now = useNow();
  const [actionNote, setActionNote] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);

  const stored = parseStoredSuggestion(raw);
  const storedItem = stored ? (items.find((item) => item.id === stored.id) ?? null) : null;
  const suggestedItem = hidden ? null : storedItem;
  const locked = Boolean(stored && storedItem && now > 0 && isWithinLockWindow(stored, now));
  const allowReroll = Boolean(stored && suggestedItem && now > 0 && canReroll(stored, now));

  const note =
    actionNote ??
    (locked && stored
      ? `Locked in for today. Come back in ${hoursUntilUnlock(stored, now)}h for a new pick.`
      : null);

  const suggest = () => {
    const candidates = suggestionCandidates(items);
    if (candidates.length === 0) {
      setActionNote("No unwatched movies to suggest yet.");
      setHidden(true);
      return;
    }
    if (locked) {
      setActionNote("One pick per 24h. That is your movie.");
      return;
    }
    const pick = pickRandom(candidates) as MediaItem;
    setRaw(serializeSuggestion({ id: pick.id, at: Date.now(), rerollCount: 0 }));
    setHidden(false);
    setActionNote("You said you cannot decide. Watch this one.");
    onPicked();
  };

  const reroll = () => {
    if (!allowReroll || !stored || !suggestedItem) return false;
    const pick = pickRandom(suggestionCandidates(items, suggestedItem.id));
    if (!pick) {
      setActionNote("No alternative unwatched movies right now.");
      return false;
    }
    setRaw(serializeSuggestion({ id: pick.id, at: stored.at, rerollCount: stored.rerollCount + 1 }));
    setActionNote("Reroll limit reached. This is your final pick.");
    onPicked();
    return true;
  };

  return { suggestedItem, note, locked, allowReroll, suggest, reroll };
}
