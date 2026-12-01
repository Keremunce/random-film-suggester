import type { MediaItem } from "@/app/context/MovieContext";
import { isMediaItem, normalizeMediaItem } from "@/utils/mediaItem";

export const MEDIA_STORAGE_KEY = "rfs_media_items";
export const MEDIA_BACKUP_KEY = `${MEDIA_STORAGE_KEY}_backup`;

type StorageLike = Pick<Storage, "getItem" | "setItem">;

const backupRaw = (storage: StorageLike, raw: string) => {
  try {
    storage.setItem(MEDIA_BACKUP_KEY, raw);
  } catch {
    // Storage full or unavailable; nothing more we can do.
  }
};

/**
 * Reads the saved library. Invalid entries are skipped and unreadable data is
 * copied to a backup key first, so the next save can never silently destroy it.
 */
export function loadMediaItems(storage: StorageLike): MediaItem[] {
  let raw: string | null;
  try {
    raw = storage.getItem(MEDIA_STORAGE_KEY);
  } catch (err) {
    console.error("Failed to read media items from storage", err);
    return [];
  }
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Stored media items are not an array");

    const valid = parsed.filter(isMediaItem);
    if (valid.length !== parsed.length) {
      backupRaw(storage, raw);
      console.warn(`Skipped ${parsed.length - valid.length} invalid stored media items`);
    }
    return valid.map(normalizeMediaItem);
  } catch (err) {
    console.error("Failed to load media items from storage", err);
    backupRaw(storage, raw);
    return [];
  }
}

export function saveMediaItems(storage: StorageLike, items: MediaItem[]): void {
  try {
    storage.setItem(MEDIA_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.error("Failed to save media items to storage", err);
  }
}
