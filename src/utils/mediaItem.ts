import type { MediaItem } from "@/app/context/MovieContext";

const isNullableString = (value: unknown): value is string | null | undefined =>
  value === undefined || value === null || typeof value === "string";

/**
 * Runtime guard for MediaItem records coming from untrusted sources
 * (localStorage, imported backup files).
 */
export const isMediaItem = (value: unknown): value is MediaItem => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    typeof item.tmdbId === "number" &&
    Number.isInteger(item.tmdbId) &&
    item.tmdbId > 0 &&
    (item.type === "movie" || item.type === "tv") &&
    typeof item.title === "string" &&
    (item.status === "watched" || item.status === "watchlist") &&
    (item.rating === null ||
      item.rating === undefined ||
      (typeof item.rating === "number" && Number.isFinite(item.rating))) &&
    isNullableString(item.posterPath) &&
    isNullableString(item.releaseDate) &&
    isNullableString(item.addedAt) &&
    isNullableString(item.watchedAt)
  );
};

/** Fills optional fields so every item matches the MediaItem shape exactly. */
export const normalizeMediaItem = (item: MediaItem): MediaItem => ({
  id: item.id,
  tmdbId: item.tmdbId,
  type: item.type,
  title: item.title,
  posterPath: item.posterPath ?? null,
  releaseDate: item.releaseDate ?? null,
  status: item.status,
  rating: item.rating ?? null,
  addedAt: item.addedAt ?? new Date().toISOString(),
  watchedAt: item.watchedAt ?? null,
});
