"use client";

import { useEffect, useState } from "react";
import type { MediaListItem } from "@/hooks/useMediaList";

type GenreCount = { id: number; name: string; count: number };
type Loaded = { key: string; genres: GenreCount[]; items: MediaListItem[]; error: string | null };

/** Recommends movies from the most common genres on the user's watchlist. */
export function useTasteRecommendations(watchlistMovieIds: number[]) {
  const ids = watchlistMovieIds.slice(0, 12).join(",");
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!ids) return;
    const controller = new AbortController();
    const { signal } = controller;

    const load = async () => {
      const res = await fetch(`/api/movie-genres?ids=${encodeURIComponent(ids)}`, { signal });
      if (!res.ok) throw new Error("genres");
      const data: { results?: { genres: { id: number; name: string }[] }[] } = await res.json();
      const counts = new Map<number, GenreCount>();
      for (const entry of data.results ?? []) {
        for (const genre of entry.genres) {
          const current = counts.get(genre.id);
          counts.set(genre.id, { id: genre.id, name: genre.name, count: (current?.count ?? 0) + 1 });
        }
      }
      const genres = [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 3);
      if (genres.length === 0) return { genres, items: [] };
      const discoverRes = await fetch(`/api/discover?with_genres=${genres.map((g) => g.id).join(",")}`, { signal });
      if (!discoverRes.ok) throw new Error("discover");
      const discoverData: { results?: MediaListItem[] } = await discoverRes.json();
      return { genres, items: discoverData.results ?? [] };
    };

    load()
      .then(({ genres, items }) => setLoaded({ key: ids, genres, items, error: null }))
      .catch(() => {
        if (!signal.aborted) setLoaded({ key: ids, genres: [], items: [], error: "Couldn't build your picks." });
      });
    return () => controller.abort();
  }, [ids]);

  const current = ids && loaded?.key === ids ? loaded : null;
  return {
    enabled: Boolean(ids),
    genres: current?.genres ?? [],
    items: current?.items ?? [],
    loading: Boolean(ids) && !current,
    error: current?.error ?? null,
  };
}
