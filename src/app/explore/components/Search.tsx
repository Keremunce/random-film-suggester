import { MagnifyingGlass } from "@phosphor-icons/react/dist/csr/MagnifyingGlass";
import { X } from "@phosphor-icons/react/dist/csr/X";
import type { MediaItem } from "@/app/context/MovieContext";
import { DiscoveryCard } from "@/components/DiscoveryCard";
import { PosterGrid } from "@/components/PosterGrid";
import { StateMessage } from "@/components/StateMessage";
import type { SearchResultData } from "../exploreState";
import styles from "../style.module.css";

type FieldProps = {
  query: string;
  onQueryChange: (value: string) => void;
};

export function SearchField({ query, onQueryChange }: FieldProps) {
  return (
    <div className={styles.searchField} role="search">
      <MagnifyingGlass className={styles.searchIcon} aria-hidden="true" />
      <input
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        placeholder="Search films and series"
        aria-label="Search films and series"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        className={styles.searchInput}
      />
      {query && (
        <button type="button" className={styles.clearSearch} onClick={() => onQueryChange("")} aria-label="Clear search">
          <X weight="bold" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

type ResultsProps = {
  query: string;
  results: SearchResultData[];
  loading: boolean;
  error: string | null;
  findExisting: (item: SearchResultData) => MediaItem | undefined;
  onToggleWatchlist: (item: SearchResultData) => void;
  onMarkWatched: (item: SearchResultData) => void;
  onOpenDetail: (item: SearchResultData) => void;
};

export function SearchResults({
  query,
  results,
  loading,
  error,
  findExisting,
  onToggleWatchlist,
  onMarkWatched,
  onOpenDetail,
}: ResultsProps) {
  const trimmed = query.trim();
  if (!trimmed) return null;

  return (
    <section className={styles.section} aria-labelledby="search-results-title">
      <div className={styles.sectionHeader}>
        <h2 id="search-results-title" className={styles.sectionTitle}>
          Results for &ldquo;{trimmed}&rdquo;
        </h2>
        <p className={styles.sectionMeta} aria-live="polite">
          {loading ? "Searching…" : error ? "" : `${results.length} ${results.length === 1 ? "title" : "titles"}`}
        </p>
      </div>

      {error ? (
        <StateMessage compact tone="error" title={error} />
      ) : loading && results.length === 0 ? (
        <PosterGrid loading skeletonCount={6} label="search results" />
      ) : results.length === 0 ? (
        <StateMessage title="No titles match that search" description="Check the spelling or try the original title." />
      ) : (
        <div className={loading ? styles.stale : undefined}>
          <PosterGrid label={`Search results for ${trimmed}`}>
            {results.map((item) => {
              const existing = findExisting(item);
              return (
                <DiscoveryCard
                  key={`${item.type}-${item.tmdbId}`}
                  item={item}
                  isSaved={existing?.status === "watchlist"}
                  isWatched={existing?.status === "watched"}
                  onOpen={() => onOpenDetail(item)}
                  onWatchlistAction={() => onToggleWatchlist(item)}
                  onMarkWatched={() => onMarkWatched(item)}
                />
              );
            })}
          </PosterGrid>
        </div>
      )}
    </section>
  );
}
