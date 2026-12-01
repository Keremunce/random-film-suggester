import type { MediaItem, MovieAction } from "@/app/context/MovieContext";

/** Opaque local id. Works without crypto.randomUUID (unavailable on plain-http LAN hosts). */
export const generateId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

export type MediaSummary = Pick<MediaItem, "tmdbId" | "type" | "title" | "posterPath" | "releaseDate">;

export type MediaActionPlan = {
  action: MovieAction | null;
  toast: { message: string; variant?: "default" | "warning" };
};

export const findLibraryItem = (items: MediaItem[], media: Pick<MediaItem, "tmdbId" | "type">) =>
  items.find((item) => item.tmdbId === media.tmdbId && item.type === media.type);

const newItem = (media: MediaSummary, status: MediaItem["status"]): MovieAction => ({
  type: "ADD_ITEM",
  payload: {
    id: generateId(),
    tmdbId: media.tmdbId,
    type: media.type,
    title: media.title,
    posterPath: media.posterPath,
    releaseDate: media.releaseDate,
    status,
    rating: null,
    addedAt: new Date().toISOString(),
  },
});

/** Watchlist button: add if missing, remove if already on the watchlist, move back if watched. */
export const planWatchlistToggle = (existing: MediaItem | undefined, media: MediaSummary): MediaActionPlan => {
  if (!existing) return { action: newItem(media, "watchlist"), toast: { message: "Added to Watchlist" } };
  if (existing.status === "watchlist") {
    return { action: { type: "REMOVE_ITEM", payload: { id: existing.id } }, toast: { message: "Removed from Watchlist" } };
  }
  return {
    action: { type: "UPDATE_ITEM", payload: { ...existing, status: "watchlist" } },
    toast: { message: "Added to Watchlist" },
  };
};

/** "I watched" button: add as watched, or promote an existing watchlist entry. */
export const planMarkWatched = (existing: MediaItem | undefined, media: MediaSummary): MediaActionPlan => {
  if (!existing) return { action: newItem(media, "watched"), toast: { message: "Marked as Watched" } };
  if (existing.status === "watched") {
    return { action: null, toast: { message: "Already in your list", variant: "warning" } };
  }
  return {
    action: { type: "UPDATE_ITEM", payload: { ...existing, status: "watched" } },
    toast: { message: "Marked as Watched" },
  };
};
