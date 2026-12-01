import { SORT_OPTIONS, type ExploreFilters, type Genre } from "../exploreState";
import styles from "../style.module.css";

type Props = {
  genres: Genre[];
  filters: ExploreFilters;
  maxYear: number;
  onToggleGenre: (id: number) => void;
  onChange: (patch: Partial<ExploreFilters>) => void;
};

export function FiltersPanel({ genres, filters, maxYear, onToggleGenre, onChange }: Props) {
  return (
    <section className={styles.filters}>
      <div className={styles.filterBlock}>
        <h3>Genre</h3>
        <div className={styles.genreGrid}>
          {genres.map((genre) => (
            <button
              key={genre.id}
              type="button"
              className={`${styles.genreChip} ${filters.selectedGenres.includes(genre.id) ? styles.active : ""}`}
              onClick={() => onToggleGenre(genre.id)}
            >
              {genre.name}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.filterRow}>
        <label className={styles.filterField}>
          <span>Release Year</span>
          <input
            type="number"
            min="1900"
            max={maxYear}
            value={filters.releaseYear}
            onChange={(e) => onChange({ releaseYear: e.target.value })}
            placeholder="2024"
          />
        </label>

        <label className={styles.filterField}>
          <span>Minimum Vote</span>
          <input
            type="number"
            min="0"
            max="10"
            step="0.5"
            value={filters.minVote}
            onChange={(e) => onChange({ minVote: e.target.value })}
            placeholder="7"
          />
        </label>

        <label className={styles.filterField}>
          <span>Sort By</span>
          <select value={filters.sortBy} onChange={(e) => onChange({ sortBy: e.target.value })}>
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
