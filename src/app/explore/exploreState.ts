export type Genre = { id: number; name: string };

export type MovieItem = {
  tmdbId: number;
  type: "movie";
  title: string;
  posterPath: string | null;
  releaseDate: string | null;
  voteAverage: number | null;
};

export type SearchResultData = {
  tmdbId: number;
  type: "movie" | "tv";
  title: string;
  posterPath: string | null;
  releaseDate: string | null;
  overview: string | null;
  voteAverage: number | null;
};

export type ExploreFilters = {
  selectedGenres: number[];
  releaseYear: string;
  minVote: string;
  sortBy: string;
};

export type DiscoverPage = {
  query: string;
  results: MovieItem[];
  page: number;
  totalPages: number;
};

export type ExploreSnapshot = ExploreFilters & {
  results: MovieItem[];
  page: number;
  totalPages: number;
  queryString: string;
  scrollY: number;
};

export const EXPLORE_SNAPSHOT_KEY = "media-tracker:explore-snapshot";

export const DEFAULT_FILTERS: ExploreFilters = {
  selectedGenres: [],
  releaseYear: "",
  minVote: "",
  sortBy: "popularity.desc",
};

export const SORT_OPTIONS = [
  { value: "popularity.desc", label: "Popularity" },
  { value: "vote_average.desc", label: "Rating" },
];

/** Query string for /api/discover (without page). */
export const buildDiscoverQuery = ({ selectedGenres, releaseYear, minVote, sortBy }: ExploreFilters) => {
  const params = new URLSearchParams();
  if (selectedGenres.length > 0) params.set("with_genres", selectedGenres.join(","));
  if (releaseYear) params.set("primary_release_year", releaseYear);
  if (minVote) params.set("vote_average_gte", minVote);
  if (sortBy) params.set("sort_by", sortBy);
  return params.toString();
};

export const toggleGenre = (selected: number[], id: number) =>
  selected.includes(id) ? selected.filter((genreId) => genreId !== id) : [...selected, id];

/** Appends a page of results, skipping movies already shown. */
export const mergeResults = (current: MovieItem[], next: MovieItem[]) => {
  const seen = new Set(current.map((item) => item.tmdbId));
  return [...current, ...next.filter((item) => !seen.has(item.tmdbId))];
};

export type RestoredExplore = {
  filters: ExploreFilters;
  scrollY: number;
  /** Present only when the cached results belong to the restored filters. */
  data: DiscoverPage | null;
};

/** Validates a sessionStorage snapshot; anything malformed is ignored. */
export const parseExploreSnapshot = (raw: string | null): RestoredExplore | null => {
  if (!raw) return null;
  let snapshot: Partial<ExploreSnapshot>;
  try {
    snapshot = JSON.parse(raw) as Partial<ExploreSnapshot>;
  } catch {
    return null;
  }
  if (
    typeof snapshot !== "object" ||
    snapshot === null ||
    !Array.isArray(snapshot.selectedGenres) ||
    !snapshot.selectedGenres.every((id) => typeof id === "number") ||
    typeof snapshot.releaseYear !== "string" ||
    typeof snapshot.minVote !== "string" ||
    typeof snapshot.sortBy !== "string" ||
    typeof snapshot.scrollY !== "number"
  ) {
    return null;
  }

  const filters: ExploreFilters = {
    selectedGenres: snapshot.selectedGenres,
    releaseYear: snapshot.releaseYear,
    minVote: snapshot.minVote,
    sortBy: snapshot.sortBy,
  };
  const queryString = buildDiscoverQuery(filters);

  const hasMatchingResults =
    snapshot.queryString === queryString &&
    Array.isArray(snapshot.results) &&
    typeof snapshot.page === "number" &&
    Number.isInteger(snapshot.page) &&
    snapshot.page > 0 &&
    typeof snapshot.totalPages === "number" &&
    Number.isInteger(snapshot.totalPages) &&
    snapshot.totalPages >= snapshot.page;

  return {
    filters,
    scrollY: snapshot.scrollY,
    data: hasMatchingResults
      ? {
          query: queryString,
          results: snapshot.results as MovieItem[],
          page: snapshot.page as number,
          totalPages: snapshot.totalPages as number,
        }
      : null,
  };
};

export const buildExploreSnapshot = (
  filters: ExploreFilters,
  data: DiscoverPage | null,
  scrollY: number,
): ExploreSnapshot => {
  const queryString = buildDiscoverQuery(filters);
  const current = data?.query === queryString ? data : null;
  return {
    ...filters,
    results: current?.results ?? [],
    page: current?.page ?? 0,
    totalPages: current?.totalPages ?? 1,
    queryString,
    scrollY,
  };
};
