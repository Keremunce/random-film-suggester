"use client";

import { useContext, useMemo, useState } from "react";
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
import { SuggestedPick } from "./components/SuggestedPick";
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
  const removeItem = (id: string) => dispatch({ type: "REMOVE_ITEM", payload: { id } });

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

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1>My List</h1>
        <p className={styles.count}>{sortedItems.length} items</p>
      </div>

      <SuggestBanner
        locked={suggestion.locked}
        note={suggestion.note}
        allowReroll={suggestion.allowReroll}
        diceAnimating={diceAnimating}
        onSuggest={suggestion.suggest}
        onReroll={handleReroll}
      />

      {suggestion.suggestedItem && <SuggestedPick item={suggestion.suggestedItem} />}

      <div className={styles.searchRow}>
        <input
          type="text"
          placeholder="Search in my list..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={styles.searchInput}
        />
      </div>

      <div className={styles.filters}>
        <div className={styles.filterGroup}>
          <SegmentedControl
            ariaLabel="Filter list by status"
            value={statusFilter}
            onChange={setStatusFilter}
            className={styles.segmentedFull}
            stretch
            options={[
              { value: "all", label: `All (${counts.all})` },
              { value: "watched", label: `Watched (${counts.watched})` },
              { value: "watchlist", label: `Watchlist (${counts.watchlist})` },
              { value: "upcoming", label: `Upcoming (${counts.upcoming})` },
            ]}
          />
        </div>

        <div className={styles.filterGroup}>
          <SegmentedControl
            ariaLabel="Filter list by type"
            value={typeFilter}
            onChange={setTypeFilter}
            className={styles.segmentedFull}
            stretch
            options={[
              { value: "all", label: `All (${typeCounts.all})` },
              { value: "movie", label: `Movies (${typeCounts.movies})` },
              { value: "tv", label: `Series (${typeCounts.series})` },
            ]}
          />
        </div>
      </div>

      <div className={styles.subcategoryFilters}>
        <SegmentedControl
          ariaLabel="Filter list by genre"
          value={genreFilter}
          onChange={setGenreFilter}
          className={styles.subcategoryControl}
          stretch
          options={GENRE_FILTERS}
        />
        <div className={`${styles.filterGroup} ${styles.sortGroup}`}>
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
      {genres.loading && genreFilter !== "all" && (
        <p className={styles.genreStatus} role="status">
          Loading {genreFilter} titles...
        </p>
      )}
      {genres.error && (
        <p className={styles.genreError} role="alert">
          {genres.error}
        </p>
      )}

      {sortedItems.length > 0 && (
        <div className={styles.selectRow}>
          <button type="button" className={styles.selectAllButton} onClick={selection.toggleAllVisible}>
            {selection.allVisibleSelected ? "Clear selection" : "Select all"}
          </button>
        </div>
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

      {sortedItems.length === 0 ? (
        <div className={styles.empty}>
          <p>
            {genres.loading
              ? `Finding ${genreFilter} titles...`
              : genreFilter !== "all" && state.items.length > 0
                ? `No ${genreFilter} titles match these filters`
                : "No items in your list"}
          </p>
          <p className={styles.hint}>
            {genreFilter !== "all" && state.items.length > 0
              ? "Try another genre or adjust your filters"
              : "Search and add movies or series to get started"}
          </p>
        </div>
      ) : (
        <div className={styles.items}>
          {sortedItems.map((item) => (
            <MediaCard
              key={item.id}
              item={item}
              onUpdate={updateItem}
              onRemove={removeItem}
              selectable
              selected={selection.isSelected(item.id)}
              onSelectChange={(checked) => selection.setSelected(item.id, checked)}
            />
          ))}
        </div>
      )}

      <Confetti active={confettiActive} />
    </div>
  );
}
