import type { MediaItem } from "@/app/context/MovieContext";
import { SearchResult } from "@/components/SearchResult";
import type { SearchResultData } from "../exploreState";
import styles from "../style.module.css";

type Props = {
  query: string;
  results: SearchResultData[];
  loading: boolean;
  error: string | null;
  pressedId: number | null;
  findExisting: (item: SearchResultData) => MediaItem | undefined;
  onQueryChange: (value: string) => void;
  onToggleWatchlist: (item: SearchResultData) => void;
  onMarkWatched: (item: SearchResultData) => void;
  onOpenDetail: (item: SearchResultData) => void;
};

export function SearchSection({
  query,
  results,
  loading,
  error,
  pressedId,
  findExisting,
  onQueryChange,
  onToggleWatchlist,
  onMarkWatched,
  onOpenDetail,
}: Props) {
  return (
    <section className={styles.searchSection}>
      <div className={styles.searchHeader}>
        <div>
          <h2>Search</h2>
          <p>Find movies and series from TMDB.</p>
        </div>
      </div>
      <div className={styles.searchBox}>
        <input
          type="text"
          placeholder="Search movies, series..."
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          className={styles.searchInput}
        />
      </div>

      {error && <div className={styles.error}>{error}</div>}
      {loading && <div className={styles.loading}>Searching...</div>}

      {!loading && results.length === 0 && query && <div className={styles.empty}>No results found.</div>}

      {!loading && !query && <div className={styles.empty}>Start typing to search</div>}

      {results.length > 0 && (
        <div className={styles.searchResults}>
          {results.map((item) => {
            const existing = findExisting(item);
            return (
              <SearchResult
                key={`${item.type}-${item.tmdbId}`}
                tmdbId={item.tmdbId}
                title={item.title}
                type={item.type}
                posterPath={item.posterPath}
                releaseDate={item.releaseDate}
                overview={item.overview}
                voteAverage={item.voteAverage}
                onAdd={() => onToggleWatchlist(item)}
                onAddWatched={() => onMarkWatched(item)}
                isAdded={existing?.status === "watchlist"}
                isWatched={existing?.status === "watched"}
                onOpenDetail={() => onOpenDetail(item)}
                isPressed={pressedId === item.tmdbId}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
