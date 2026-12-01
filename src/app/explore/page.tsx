"use client";

import { Suspense, useContext, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MovieContext } from "@/app/context/MovieContext";
import { MovieDetailSheet } from "@/components/MovieDetailSheet";
import { showToast } from "@/utils/showToast";
import {
  findLibraryItem,
  planMarkWatched,
  planWatchlistToggle,
  type MediaActionPlan,
  type MediaSummary,
} from "@/utils/mediaActions";
import {
  buildDiscoverQuery,
  DEFAULT_FILTERS,
  EXPLORE_SNAPSHOT_KEY,
  parseExploreSnapshot,
  toggleGenre,
  type ExploreFilters,
  type RestoredExplore,
  type SearchResultData,
} from "./exploreState";
import { useGenreList } from "./hooks/useGenreList";
import { useDiscoverResults } from "./hooks/useDiscoverResults";
import { useTmdbSearch } from "./hooks/useTmdbSearch";
import { useExplorePersistence } from "./hooks/useExplorePersistence";
import { SearchSection } from "./components/SearchSection";
import { FiltersPanel } from "./components/FiltersPanel";
import { ResultsSection } from "./components/ResultsSection";
import styles from "./style.module.css";

const PRESS_FEEDBACK_MS = 120;

// This component renders client-side only (useSearchParams under Suspense),
// so reading sessionStorage in a state initializer is safe.
const readSnapshot = (): RestoredExplore | null => {
  try {
    return parseExploreSnapshot(sessionStorage.getItem(EXPLORE_SNAPSHOT_KEY));
  } catch (err) {
    console.error("Failed to restore Explore state.", err);
    return null;
  }
};

function ExplorePageContent() {
  const context = useContext(MovieContext);
  if (!context) throw new Error("MovieContext not found");
  const { state, dispatch } = context;
  const router = useRouter();
  const searchParams = useSearchParams();

  const [restored] = useState(readSnapshot);
  const [filters, setFilters] = useState<ExploreFilters>(restored?.filters ?? DEFAULT_FILTERS);
  const [maxYear] = useState(() => new Date().getFullYear());
  const [selectedItem, setSelectedItem] = useState<SearchResultData | null>(null);
  const [pressedId, setPressedId] = useState<number | null>(null);

  const genres = useGenreList();
  const discover = useDiscoverResults(buildDiscoverQuery(filters), restored?.data ?? null);
  const search = useTmdbSearch(searchParams.get("q") || "");
  useExplorePersistence(filters, discover.data, restored?.scrollY ?? null);

  const findExisting = (media: Pick<MediaSummary, "tmdbId" | "type">) => findLibraryItem(state.items, media);

  const run = ({ action, toast }: MediaActionPlan) => {
    if (action) dispatch(action);
    showToast(toast.message, toast.variant);
  };

  const flashPressed = (tmdbId: number) => {
    setPressedId(tmdbId);
    window.setTimeout(() => setPressedId(null), PRESS_FEEDBACK_MS);
  };

  const handleSearchChange = (value: string) => {
    search.setQuery(value);
    const trimmed = value.trim();
    router.replace(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : "/explore", { scroll: false });
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.kicker}>Explore</p>
          <h1 className={styles.title}>Find movies by your filters</h1>
        </div>
        <p className={styles.subtitle}>Mix and match genres, years, and ratings to discover something new.</p>
      </header>

      <SearchSection
        query={search.query}
        results={search.results}
        loading={search.loading}
        error={search.error}
        pressedId={pressedId}
        findExisting={findExisting}
        onQueryChange={handleSearchChange}
        onToggleWatchlist={(item) => {
          flashPressed(item.tmdbId);
          run(planWatchlistToggle(findExisting(item), item));
        }}
        onMarkWatched={(item) => {
          flashPressed(item.tmdbId);
          run(planMarkWatched(findExisting(item), item));
        }}
        onOpenDetail={setSelectedItem}
      />

      <FiltersPanel
        genres={genres}
        filters={filters}
        maxYear={maxYear}
        onToggleGenre={(id) => setFilters((f) => ({ ...f, selectedGenres: toggleGenre(f.selectedGenres, id) }))}
        onChange={(patch) => setFilters((f) => ({ ...f, ...patch }))}
      />

      <ResultsSection
        results={discover.results}
        loading={discover.loading}
        loadingMore={discover.loadingMore}
        error={discover.error}
        hasMore={discover.page < discover.totalPages}
        findExisting={findExisting}
        onOpen={(item) => router.push(`/detail/${item.type}/${item.tmdbId}`)}
        onToggleWatchlist={(item) => run(planWatchlistToggle(findExisting(item), item))}
        onMarkWatched={(item) => run(planMarkWatched(findExisting(item), item))}
        onLoadMore={discover.loadMore}
      />

      <MovieDetailSheet movie={selectedItem} open={Boolean(selectedItem)} onClose={() => setSelectedItem(null)} />
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className={styles.loading}>Loading...</div>}>
      <ExplorePageContent />
    </Suspense>
  );
}
