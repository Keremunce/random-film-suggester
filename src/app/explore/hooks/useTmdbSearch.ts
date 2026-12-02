"use client";

import { useEffect, useState } from "react";
import type { SearchResultData } from "../exploreState";

const DEBOUNCE_MS = 300;

type SearchResponse = { query: string; results: SearchResultData[]; error: string | null };

/**
 * Debounced TMDB search. Out-of-order responses are discarded (each new query
 * aborts the previous request). `urlQuery` changes made outside the input
 * (e.g. back/forward navigation) are adopted during render.
 */
export function useTmdbSearch(urlQuery: string) {
  const [query, setQuery] = useState(urlQuery);
  const [syncedUrlQuery, setSyncedUrlQuery] = useState(urlQuery);
  const [response, setResponse] = useState<SearchResponse | null>(null);

  if (urlQuery !== syncedUrlQuery) {
    setSyncedUrlQuery(urlQuery);
    if (urlQuery !== query.trim()) setQuery(urlQuery);
  }

  const trimmed = query.trim();

  useEffect(() => {
    if (!trimmed) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        if (res.status === 429) {
          setResponse({ query: trimmed, results: [], error: "You're searching very quickly. Wait a moment, then try again." });
          return;
        }
        if (!res.ok) throw new Error("Search failed");
        const data = (await res.json()) as { results?: SearchResultData[] };
        setResponse({ query: trimmed, results: data.results || [], error: null });
      } catch {
        if (controller.signal.aborted) return;
        setResponse({ query: trimmed, results: [], error: "Failed to search. Please try again." });
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  const isCurrent = Boolean(trimmed) && response?.query === trimmed;
  return {
    query,
    setQuery,
    results: trimmed ? (response?.results ?? []) : [],
    loading: Boolean(trimmed) && !isCurrent,
    error: isCurrent ? response.error : null,
  };
}
