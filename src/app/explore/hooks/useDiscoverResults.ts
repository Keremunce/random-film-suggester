"use client";

import { useEffect, useState } from "react";
import { mergeResults, type DiscoverPage, type MovieItem } from "../exploreState";

type DiscoverResponse = { results?: MovieItem[]; total_pages?: number };

const fetchDiscoverPage = async (query: string, page: number, signal?: AbortSignal) => {
  const params = new URLSearchParams(query);
  params.set("page", String(page));
  const res = await fetch(`/api/discover?${params.toString()}`, { signal });
  if (!res.ok) throw new Error("Failed to load discoveries");
  return (await res.json()) as DiscoverResponse;
};

/**
 * Paged /api/discover results for a filter query string. Results for a
 * previous query are never shown for a new one; loading/error are derived.
 */
export function useDiscoverResults(queryString: string, initial: DiscoverPage | null) {
  const [data, setData] = useState<DiscoverPage | null>(initial);
  const [failedQuery, setFailedQuery] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreFailedQuery, setLoadMoreFailedQuery] = useState<string | null>(null);

  const current = data?.query === queryString ? data : null;
  const needsFetch = !current && failedQuery !== queryString;

  useEffect(() => {
    if (!needsFetch) return;
    const controller = new AbortController();
    fetchDiscoverPage(queryString, 1, controller.signal)
      .then((res) => {
        setData({ query: queryString, results: res.results || [], page: 1, totalPages: res.total_pages ?? 1 });
        setFailedQuery(null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailedQuery(queryString);
      });
    return () => controller.abort();
  }, [needsFetch, queryString]);

  const loadMore = async () => {
    if (!current || loadingMore || current.page >= current.totalPages) return;
    const nextPage = current.page + 1;
    setLoadingMore(true);
    setLoadMoreFailedQuery(null);
    try {
      const res = await fetchDiscoverPage(queryString, nextPage);
      setData((prev) =>
        prev?.query === queryString
          ? {
              query: queryString,
              results: mergeResults(prev.results, res.results || []),
              page: nextPage,
              totalPages: res.total_pages ?? nextPage,
            }
          : prev,
      );
    } catch {
      setLoadMoreFailedQuery(queryString);
    } finally {
      setLoadingMore(false);
    }
  };

  return {
    data: current,
    results: current?.results ?? [],
    page: current?.page ?? 0,
    totalPages: current?.totalPages ?? 1,
    loading: needsFetch,
    loadingMore,
    error:
      failedQuery === queryString
        ? "Failed to load results."
        : loadMoreFailedQuery === queryString
          ? "Failed to load more results. Please try again."
          : null,
    loadMore,
    /** Re-request page 1 after a failure. */
    retry: () => setFailedQuery(null),
  };
}
