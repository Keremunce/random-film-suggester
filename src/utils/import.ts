import type { MediaItem } from "@/app/context/MovieContext";
import { isMediaItem, normalizeMediaItem } from "@/utils/mediaItem";

/** Parses and validates the contents of an exported JSON backup. */
export const parseMediaItemsJson = (content: string): MediaItem[] => {
  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch {
    throw new Error("Failed to parse JSON");
  }

  if (!Array.isArray(data)) {
    throw new Error("Invalid file format: expected array");
  }
  if (!data.every(isMediaItem)) {
    throw new Error("Invalid file structure: missing required fields");
  }
  return data.map(normalizeMediaItem);
};

export const importUtils = {
  /**
   * Read a JSON backup file. Callers merge the result with existing items,
   * identifying media by type and TMDB ID.
   */
  fromJSON: async (file: File): Promise<MediaItem[]> => {
    let content: string;
    try {
      content = await file.text();
    } catch {
      throw new Error("Failed to read file");
    }
    return parseMediaItemsJson(content);
  },
};

const mediaKey = (item: Pick<MediaItem, "type" | "tmdbId">) => `${item.type}:${item.tmdbId}`;

/**
 * Returns imported items not already in the library. TMDB ids can collide
 * between movies and series, so identity is type + id. Duplicates inside the
 * imported file are collapsed to their first occurrence.
 */
export const selectNewImportedItems = (existing: MediaItem[], imported: MediaItem[]) => {
  const seen = new Set(existing.map(mediaKey));
  const newItems: MediaItem[] = [];
  for (const item of imported) {
    const key = mediaKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    newItems.push(item);
  }
  return { newItems, skipped: imported.length - newItems.length };
};
