"use client";

import { useContext, useMemo, useState } from "react";
import Link from "next/link";
import { MagnifyingGlass } from "@phosphor-icons/react/dist/csr/MagnifyingGlass";
import { ArrowsClockwise } from "@phosphor-icons/react/dist/csr/ArrowsClockwise";
import { DownloadSimple } from "@phosphor-icons/react/dist/csr/DownloadSimple";
import { FilmReel } from "@phosphor-icons/react/dist/csr/FilmReel";
import { PageHeader } from "@/components/PageHeader";
import { StateMessage } from "@/components/StateMessage";
import { buttonClassName } from "@/components/ui/button";
import { showUndoToast } from "@/utils/showToast";
import { MediaCard } from "@/components/MediaCard";
import { MovieContext, type MediaItem } from "@/app/context/MovieContext";
import { filterUtils, type StatusFilter, type TypeFilter } from "@/utils/filters";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Select, SelectContent, SelectItem } from "@/components/ui/select";
import { useRetriggerableFlag } from "@/hooks/useRetriggerableFlag";
import {
  buildListView,
  countByStatus,
  countByType,
  GENRE_FILTERS,
  isListSort,
  LIST_SORT_OPTIONS,
  type GenreFilter,
  type ListSort,
} from "./listView";
import { useItemGenres } from "./hooks/useItemGenres";
import { useListSelection } from "./hooks/useListSelection";
import { useDailySuggestion } from "./hooks/useDailySuggestion";
import { SuggestBanner } from "./components/SuggestBanner";
import { BulkActionBar } from "./components/BulkActionBar";
import { Confetti } from "./components/Confetti";
import styles from "./style.module.css";

export default function MyListPage() {
  const context = useContext(MovieContext);
  if (!context) throw new Error("MovieContext not found");
  const { state, dispatch } = context;

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [genreFilter, setGenreFilter] = useState<GenreFilter>("all");
  const [sortBy, setSortBy] = useState<ListSort>("recent");

  const [confettiActive, triggerConfetti] = useRetriggerableFlag(1800);
  const [diceAnimating, triggerDice] = useRetriggerableFlag(700);
  const suggestion = useDailySuggestion(state.items, triggerConfetti);

  const filteredItems = useMemo(
    () => filterUtils.filter(state.items, statusFilter, typeFilter),
    [state.items, statusFilter, typeFilter],
  );
  const genres = useItemGenres(filteredItems, genreFilter !== "all");

  const sortedItems = useMemo(
    () =>
      buildListView(state.items, {
        status: statusFilter,
        type: typeFilter,
        query,
        genre: genreFilter,
        genresByItemId: genres.genresByItemId,
        sortBy,
      }),
    [state.items, statusFilter, typeFilter, query, genreFilter, genres.genresByItemId, sortBy],
  );

  const selection = useListSelection(state.items, sortedItems);
  const counts = countByStatus(state.items);
  const typeCounts = countByType(state.items, statusFilter);

  const updateItem = (item: MediaItem) => dispatch({ type: "UPDATE_ITEM", payload: item });
  const removeItem = (id: string) => {
    const removed = state.items.find((item) => item.id === id);
    dispatch({ type: "REMOVE_ITEM", payload: { id } });
    if (removed) {
      showUndoToast(`Removed “${removed.title}”`, () => dispatch({ type: "ADD_ITEM", payload: removed }));
    }
  };

  const bulkSetStatus = (status: MediaItem["status"]) => {
    selection.selectedItems.forEach((item) => {
      if (item.status !== status) updateItem({ ...item, status });
    });
    selection.clear();
  };

  const bulkRemoveFromWatchlist = () => {
    selection.selectedItems.forEach((item) => {
      if (item.status === "watchlist") removeItem(item.id);
    });
    selection.clear();
  };

  const handleReroll = () => {
    if (!suggestion.allowReroll) return;
    triggerDice();
    suggestion.reroll();
  };

  const libraryEmpty = state.items.length === 0;

  return (
    <div className={styles.page}>
      <PageHeader
        title="My List"
        description={
          libraryEmpty
            ? "Everything you save or watch lives here, on this device."
            : `${counts.all} ${counts.all === 1 ? "title" : "titles"} · ${counts.watched} watched · ${counts.watchlist} to watch`
        }
        actions={
          <>
            {counts.watched > 0 && (
              <Link href="/suggestme" className={buttonClassName("ghost", "sm")}>
                <ArrowsClockwise weight="bold" aria-hidden="true" />
                Rewatch a favourite
              </Link>
            )}
            <Link href="/settings" className={buttonClassName("ghost", "sm")}>
              <DownloadSimple weight="bold" aria-hidden="true" />
              Import / export
            </Link>
          </>
        }
      />

      {!libraryEmpty && (
      <SuggestBanner
        item={suggestion.suggestedItem}
        locked={suggestion.locked}
        note={suggestion.note}
        allowReroll={suggestion.allowReroll}
        diceAnimating={diceAnimating}
        onSuggest={suggestion.suggest}
        onReroll={handleReroll}
      />
      )}

      {libraryEmpty ? (
        <StateMessage
          icon={<FilmReel />}
          title="Your list is empty"
          description="Save films from Discover or Explore with the bookmark button, or import a backup in Settings."
          action={
            <Link href="/" className={buttonClassName("primary")}>
              Discover films
            </Link>
          }
        />
      ) : (
        <>
          <div className={styles.toolbar}>
            <div className={styles.searchRow}>
              <div className={styles.searchField}>
                <MagnifyingGlass className={styles.searchIcon} aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Search your list"
                  aria-label="Search your list"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className={styles.searchInput}
                />
              </div>
              <div className={styles.sort}>
                <Select value={sortBy} onValueChange={(value) => isListSort(value) && setSortBy(value)}>
                  <SelectContent ariaLabel="Sort list">
                    {LIST_SORT_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <SegmentedControl
              ariaLabel="Filter list by status"
              value={statusFilter}
              onChange={setStatusFilter}
              className={styles.statusTabs}
              options={[
                { value: "all", label: `All ${counts.all}` },
                { value: "watchlist", label: `Watchlist ${counts.watchlist}` },
                { value: "watched", label: `Watched ${counts.watched}` },
                { value: "upcoming", label: `Upcoming ${counts.upcoming}` },
              ]}
            />

            <div className={styles.filterRow}>
              <SegmentedControl
                ariaLabel="Filter list by type"
                value={typeFilter}
                onChange={setTypeFilter}
                options={[
                  { value: "all", label: `All types` },
                  { value: "movie", label: `Films ${typeCounts.movies}` },
                  { value: "tv", label: `Series ${typeCounts.series}` },
                ]}
              />
              <SegmentedControl ariaLabel="Filter list by genre" value={genreFilter} onChange={setGenreFilter} options={GENRE_FILTERS} />
            </div>
          </div>

          <div className={styles.resultsBar}>
            <p className={styles.count} aria-live="polite">
              {genres.loading && genreFilter !== "all"
                ? `Finding ${genreFilter} titles…`
                : `${sortedItems.length} ${sortedItems.length === 1 ? "title" : "titles"}`}
            </p>
            {sortedItems.length > 0 && (
              <button type="button" className={styles.selectAll} onClick={selection.toggleAllVisible}>
                {selection.allVisibleSelected ? "Clear selection" : "Select all"}
              </button>
            )}
          </div>

          {genres.error && (
            <p className={styles.inlineError} role="alert">
              {genres.error}
            </p>
          )}

          {sortedItems.length === 0 ? (
            <StateMessage
              title={genres.loading ? `Finding ${genreFilter} titles…` : "Nothing matches these filters"}
              description={genres.loading ? undefined : "Try another status, type or genre, or clear the search."}
            />
          ) : (
            <ul className={styles.grid} aria-label="Your titles">
              {sortedItems.map((item) => (
                <li key={item.id}>
                  <MediaCard
                    item={item}
                    onUpdate={updateItem}
                    onRemove={removeItem}
                    selectable
                    selected={selection.isSelected(item.id)}
                    onSelectChange={(checked) => selection.setSelected(item.id, checked)}
                  />
                </li>
              ))}
            </ul>
          )}

          {selection.selectedItems.length > 0 && (
            <BulkActionBar
              selectedCount={selection.selectedItems.length}
              selectedWatchlistCount={selection.selectedItems.filter((i) => i.status === "watchlist").length}
              onMarkWatched={() => bulkSetStatus("watched")}
              onMarkUnwatched={() => bulkSetStatus("watchlist")}
              onRemoveFromWatchlist={bulkRemoveFromWatchlist}
              onClear={selection.clear}
            />
          )}
        </>
      )}

      <Confetti active={confettiActive} />
    </div>
  );
}
