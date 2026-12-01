import type { MediaItem } from "@/app/context/MovieContext";
import { filterUtils, type StatusFilter, type TypeFilter } from "@/utils/filters";
import {
  sortByOldestAdded,
  sortByRatingHigh,
  sortByRatingLow,
  sortByRecentlyAdded,
  sortByReleaseNewest,
  sortByReleaseOldest,
} from "@/utils/sortMovies";

export type GenreFilter = "all" | "action" | "comedy" | "drama";

export const GENRE_FILTERS: { value: GenreFilter; label: string }[] = [
  { value: "all", label: "All genres" },
  { value: "action", label: "Action" },
  { value: "comedy", label: "Comedy" },
  { value: "drama", label: "Drama" },
];

export const LIST_SORT_OPTIONS = [
  { value: "recent", label: "Recently Added" },
  { value: "oldest", label: "Oldest Added" },
  { value: "release-newest", label: "Release Date (Newest)" },
  { value: "release-oldest", label: "Release Date (Oldest)" },
  { value: "rating-high", label: "Rating (High to Low)" },
  { value: "rating-low", label: "Rating (Low to High)" },
] as const;

export type ListSort = (typeof LIST_SORT_OPTIONS)[number]["value"];

export const isListSort = (value: string): value is ListSort =>
  LIST_SORT_OPTIONS.some((option) => option.value === value);

const SORTERS: Record<ListSort, (items: MediaItem[]) => MediaItem[]> = {
  recent: sortByRecentlyAdded,
  oldest: sortByOldestAdded,
  "release-newest": sortByReleaseNewest,
  "release-oldest": sortByReleaseOldest,
  "rating-high": sortByRatingHigh,
  "rating-low": sortByRatingLow,
};

export const sortListItems = (items: MediaItem[], sortBy: ListSort) => SORTERS[sortBy](items);

export const searchByTitle = (items: MediaItem[], query: string) => {
  const needle = query.trim().toLowerCase();
  return needle ? items.filter((item) => item.title.toLowerCase().includes(needle)) : items;
};

export const filterByGenre = (
  items: MediaItem[],
  genre: GenreFilter,
  genresByItemId: Record<string, string[]>,
) =>
  genre === "all"
    ? items
    : items.filter((item) => genresByItemId[item.id]?.some((name) => name.toLowerCase() === genre));

export const countByStatus = (items: MediaItem[]) => ({
  all: items.length,
  watched: items.filter((i) => i.status === "watched").length,
  watchlist: items.filter((i) => i.status === "watchlist").length,
  upcoming: filterUtils.filter(items, "upcoming", "all").length,
});

export const countByType = (items: MediaItem[], status: StatusFilter) => {
  const byStatus = filterUtils.filter(items, status, "all");
  return {
    all: byStatus.length,
    movies: byStatus.filter((i) => i.type === "movie").length,
    series: byStatus.filter((i) => i.type === "tv").length,
  };
};

export type ListViewOptions = {
  status: StatusFilter;
  type: TypeFilter;
  query: string;
  genre: GenreFilter;
  genresByItemId: Record<string, string[]>;
  sortBy: ListSort;
};

/** Status/type filter -> title search -> genre filter -> sort. */
export const buildListView = (items: MediaItem[], options: ListViewOptions) =>
  sortListItems(
    filterByGenre(
      searchByTitle(filterUtils.filter(items, options.status, options.type), options.query),
      options.genre,
      options.genresByItemId,
    ),
    options.sortBy,
  );
