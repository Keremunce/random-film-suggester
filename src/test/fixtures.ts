import type { MediaItem } from "@/app/context/MovieContext";

let counter = 0;

export const makeItem = (overrides: Partial<MediaItem> = {}): MediaItem => {
  counter += 1;
  return {
    id: `item-${counter}`,
    tmdbId: 1000 + counter,
    type: "movie",
    title: `Title ${counter}`,
    posterPath: "/poster.jpg",
    releaseDate: "2010-07-15",
    status: "watchlist",
    rating: null,
    addedAt: "2024-01-01T00:00:00.000Z",
    watchedAt: null,
    ...overrides,
  };
};

/** In-memory Storage stand-in for localStorage/sessionStorage. */
export class MemoryStorage implements Pick<Storage, "getItem" | "setItem" | "removeItem"> {
  store = new Map<string, string>();
  getItem(key: string) {
    return this.store.has(key) ? (this.store.get(key) as string) : null;
  }
  setItem(key: string, value: string) {
    this.store.set(key, String(value));
  }
  removeItem(key: string) {
    this.store.delete(key);
  }
}
