"use client";

import { useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MovieContext } from "@/app/context/MovieContext";
import { DiscoveryCard } from "@/components/DiscoveryCard";
import { showToast } from "@/utils/showToast";
import { findLibraryItem, planWatchlistToggle } from "@/utils/mediaActions";
import styles from "./shared.module.css";

type ApiItem = {
  tmdbId: number;
  type: "movie";
  title: string;
  posterPath: string | null;
  releaseDate: string | null;
  voteAverage: number | null;
};

type ApiResponse = { results?: ApiItem[]; total_pages?: number };

type Collection = { items: ApiItem[]; page: number; totalPages: number | null };

const fetchCollectionPage = async (
  endpoint: string,
  page: number,
  errorMessage: string,
  signal?: AbortSignal,
): Promise<ApiResponse> => {
  const url = new URL(endpoint, "http://local");
  url.searchParams.set("page", String(page));
  const res = await fetch(`${url.pathname}${url.search}`, { signal });
  if (!res.ok) throw new Error(errorMessage);
  return (await res.json()) as ApiResponse;
};

/** Page 1 replaces the list; later pages append, skipping movies already shown. */
const mergePage = (prev: Collection, page: number, data: ApiResponse): Collection => {
  const results = data.results || [];
  const base = page === 1 ? [] : prev.items;
  const seen = new Set(base.map((entry) => entry.tmdbId));
  return {
    items: [...base, ...results.filter((entry) => !seen.has(entry.tmdbId))],
    page,
    totalPages:
      typeof data.total_pages === "number" ? data.total_pages : results.length === 0 ? page : prev.totalPages,
  };
};

type Props = {
  title: string;
  subtitle: string;
  /** API path (may include query params); `page` is appended. */
  endpoint: string;
  errorMessage: string;
};

/** Shared paged grid for the Top Rated / Upcoming / This Year movie lists. */
export function MovieCollectionPage({ title, subtitle, endpoint, errorMessage }: Props) {
  const context = useContext(MovieContext);
  if (!context) throw new Error("MovieContext not found");
  const { state, dispatch } = context;
  const router = useRouter();

  const [collection, setCollection] = useState<Collection>({ items: [], page: 0, totalPages: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasMore = collection.totalPages === null || collection.page < collection.totalPages;

  const settle = (pageToLoad: number, request: Promise<ApiResponse>, signal?: AbortSignal) =>
    request
      .then((data) => setCollection((prev) => mergePage(prev, pageToLoad, data)))
      .catch((err: unknown) => {
        if (!signal?.aborted) setError(err instanceof Error ? err.message : errorMessage);
      })
      .finally(() => {
        if (!signal?.aborted) setLoading(false);
      });

  const loadMore = () => {
    setLoading(true);
    setError(null);
    const nextPage = collection.page + 1;
    void settle(nextPage, fetchCollectionPage(endpoint, nextPage, errorMessage));
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchCollectionPage(endpoint, 1, errorMessage, controller.signal)
      .then((data) => setCollection((prev) => mergePage(prev, 1, data)))
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : errorMessage);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [endpoint, errorMessage]);

  const handleSave = (item: ApiItem) => {
    const { action, toast } = planWatchlistToggle(findLibraryItem(state.items, item), item);
    if (action) dispatch(action);
    showToast(toast.message, toast.variant);
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>
      </header>

      {error && <div className={styles.status}>{error}</div>}
      {loading && collection.items.length === 0 && <div className={styles.status}>Loading...</div>}

      {collection.items.length > 0 && (
        <div className={styles.grid}>
          {collection.items.map((item) => (
            <DiscoveryCard
              key={`movie-${item.tmdbId}`}
              item={item}
              isSaved={findLibraryItem(state.items, item)?.status === "watchlist"}
              onOpen={() => router.push(`/detail/movie/${item.tmdbId}`)}
              onWatchlistAction={() => handleSave(item)}
            />
          ))}
        </div>
      )}

      <div className={styles.loadMoreRow}>
        <button
          type="button"
          className={styles.loadMoreButton}
          onClick={loadMore}
          disabled={loading || !hasMore}
        >
          {loading ? "Loading..." : hasMore ? "Load More" : "No more results"}
        </button>
      </div>
    </div>
  );
}
