"use client";

import { useEffect, useMemo, useState } from "react";
import type { MediaListItem } from "@/hooks/useMediaList";

export type PickDetail = {
  tmdbId: number;
  type: "movie" | "tv";
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  overview: string | null;
  runtime: number | null;
  voteAverage: number | null;
  genres: { id: number; name: string }[];
};

const keyOf = (item: Pick<MediaListItem, "type" | "tmdbId">) => `${item.type}:${item.tmdbId}`;

/**
 * Random "tonight's pick" from a pool of titles. Shuffling never repeats the
 * current title; the previous detail stays on screen until the next arrives.
 */
export function useTonightsPick(pool: MediaListItem[]) {
  const [position, setPosition] = useState(() => Math.random());
  const [loaded, setLoaded] = useState<{ key: string; detail: PickDetail | null } | null>(null);

  const pick = pool.length > 0 ? pool[Math.floor(position * pool.length) % pool.length] : null;
  const pickKey = pick ? keyOf(pick) : null;

  useEffect(() => {
    if (!pick || !pickKey) return;
    const controller = new AbortController();
    fetch(`/api/media-detail/${pick.type}/${pick.tmdbId}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((detail: PickDetail) => setLoaded({ key: pickKey, detail }))
      .catch(() => {
        // Fall back to the list data we already have rather than an error screen.
        if (!controller.signal.aborted) setLoaded({ key: pickKey, detail: null });
      });
    return () => controller.abort();
  }, [pick, pickKey]);

  const fallback: PickDetail | null = useMemo(
    () =>
      pick
        ? {
            ...pick,
            backdropPath: null,
            overview: null,
            runtime: null,
            genres: [],
          }
        : null,
    [pick],
  );

  const current = loaded?.key === pickKey ? (loaded.detail ?? fallback) : null;
  // While the next pick loads, keep showing whatever was last on screen.
  const shown = current ?? (loaded ? (loaded.detail ?? null) : null);

  const shuffle = () => {
    if (pool.length < 2) return;
    const currentIndex = Math.floor(position * pool.length) % pool.length;
    let next = currentIndex;
    while (next === currentIndex) next = Math.floor(Math.random() * pool.length);
    setPosition((next + 0.5) / pool.length);
  };

  return {
    detail: shown,
    shownKey: shown ? keyOf(shown) : null,
    loading: Boolean(pickKey) && loaded?.key !== pickKey,
    canShuffle: pool.length > 1,
    shuffle,
  };
}
