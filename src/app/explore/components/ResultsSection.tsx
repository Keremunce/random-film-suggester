import Link from "next/link";
import type { MediaItem } from "@/app/context/MovieContext";
import { DiscoveryCard } from "@/components/DiscoveryCard";
import type { MovieItem } from "../exploreState";
import styles from "../style.module.css";

type Props = {
  results: MovieItem[];
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  findExisting: (item: MovieItem) => MediaItem | undefined;
  onOpen: (item: MovieItem) => void;
  onToggleWatchlist: (item: MovieItem) => void;
  onMarkWatched: (item: MovieItem) => void;
  onLoadMore: () => void;
};

export function ResultsSection({
  results,
  loading,
  loadingMore,
  error,
  hasMore,
  findExisting,
  onOpen,
  onToggleWatchlist,
  onMarkWatched,
  onLoadMore,
}: Props) {
  return (
    <section className={styles.resultsSection}>
      <div className={styles.resultsHeader}>
        <h2>Explore Results</h2>
        <Link href="/" className={styles.backLink}>
          Back to discovery
        </Link>
      </div>

      {error && <div className={styles.error}>{error}</div>}
      {loading && <div className={styles.loading}>Loading...</div>}
      {!loading && results.length === 0 && <div className={styles.empty}>No results found.</div>}

      {!loading && results.length > 0 && (
        <div className={styles.grid}>
          {results.map((item) => {
            const existing = findExisting(item);
            return (
              <DiscoveryCard
                key={`${item.type}-${item.tmdbId}`}
                item={item}
                isSaved={existing?.status === "watchlist"}
                isWatched={existing?.status === "watched"}
                onOpen={() => onOpen(item)}
                onWatchlistAction={() => onToggleWatchlist(item)}
                onMarkWatched={() => onMarkWatched(item)}
              />
            );
          })}
        </div>
      )}
      {!loading && results.length > 0 && hasMore && (
        <div className={styles.loadMoreRow}>
          <button type="button" className={styles.loadMoreButton} onClick={onLoadMore} disabled={loadingMore}>
            {loadingMore ? "Loading..." : "Show more"}
          </button>
        </div>
      )}
    </section>
  );
}
