"use client";

import { useEffect, useState } from "react";

export type MediaListItem = {
  tmdbId: number;
  type: "movie" | "tv";
  title: string;
  posterPath: string | null;
  releaseDate: string | null;
  voteAverage: number | null;
};

type Loaded = { key: string; items: MediaListItem[]; error: string | null };

/**
 * Fetches `{ results: [] }` from an internal API route. Loading/error are
 * derived from whether the response for the current URL has arrived;
 * `retry` re-requests after a failure. Pass `null` to skip fetching.
 */
export function useMediaList(url: string | null, errorMessage = "Couldn't load these titles.") {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const key = url ? `${url}#${attempt}` : null;

  useEffect(() => {
    if (!url || !key) return;
    const controller = new AbortController();
    fetch(url, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { results?: MediaListItem[] }) => setLoaded({ key, items: data.results ?? [], error: null }))
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ key, items: [], error: errorMessage });
      });
    return () => controller.abort();
  }, [url, key, errorMessage]);

  const current = key && loaded?.key === key ? loaded : null;
  return {
    items: current?.items ?? [],
    loading: Boolean(key) && !current,
    error: current?.error ?? null,
    retry: () => setAttempt((n) => n + 1),
  };
}
