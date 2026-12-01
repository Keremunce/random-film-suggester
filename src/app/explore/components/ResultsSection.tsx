import type { MediaItem } from "@/app/context/MovieContext";
import { DiscoveryCard } from "@/components/DiscoveryCard";
import { PosterGrid } from "@/components/PosterGrid";
import { StateMessage } from "@/components/StateMessage";
import { Button } from "@/components/ui/button";
import type { MovieItem } from "../exploreState";
import styles from "../style.module.css";

type Props = {
  results: MovieItem[];
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  hasFilters: boolean;
  findExisting: (item: MovieItem) => MediaItem | undefined;
  onOpen: (item: MovieItem) => void;
  onToggleWatchlist: (item: MovieItem) => void;
  onMarkWatched: (item: MovieItem) => void;
  onLoadMore: () => void;
  onRetry: () => void;
  onReset: () => void;
};

export function ResultsSection({
  results,
  loading,
  loadingMore,
  error,
  hasMore,
  hasFilters,
  findExisting,
  onOpen,
  onToggleWatchlist,
  onMarkWatched,
  onLoadMore,
  onRetry,
  onReset,
}: Props) {
  return (
    <section className={styles.section} aria-labelledby="explore-results-title">
      <div className={styles.sectionHeader}>
        <h2 id="explore-results-title" className={styles.sectionTitle}>
          {hasFilters ? "Matching films" : "Popular films"}
        </h2>
        {!loading && results.length > 0 && (
          <p className={styles.sectionMeta}>
            Showing {results.length}
            {hasMore ? "+" : ""}
          </p>
        )}
      </div>

      {error && results.length === 0 ? (
        <StateMessage
          tone="error"
          title={error}
          description="The film catalogue didn't respond."
          action={
            <Button variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          }
        />
      ) : loading ? (
        <PosterGrid loading label="films" />
      ) : results.length === 0 ? (
        <StateMessage
          title="Nothing matches these filters"
          description="Try fewer genres, a different year or a lower rating."
          action={
            hasFilters && (
              <Button variant="secondary" onClick={onReset}>
                Reset filters
              </Button>
            )
          }
        />
      ) : (
        <>
          <PosterGrid label="Explore results">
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
          </PosterGrid>
          {error && <StateMessage compact tone="error" title={error} />}
          {hasMore && (
            <div className={styles.loadMoreRow}>
              <Button variant="secondary" size="lg" onClick={onLoadMore} disabled={loadingMore} aria-busy={loadingMore}>
                {loadingMore ? "Loading…" : "Show more"}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
