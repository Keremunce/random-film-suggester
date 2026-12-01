import { ArrowCounterClockwise } from "@phosphor-icons/react/dist/csr/ArrowCounterClockwise";
import { Check } from "@phosphor-icons/react/dist/csr/Check";
import { SORT_OPTIONS, type ExploreFilters, type Genre } from "../exploreState";
import styles from "../style.module.css";

const VOTE_OPTIONS = ["5", "6", "7", "8"];

type Props = {
  genres: Genre[];
  filters: ExploreFilters;
  maxYear: number;
  activeCount: number;
  onToggleGenre: (id: number) => void;
  onChange: (patch: Partial<ExploreFilters>) => void;
  onReset: () => void;
};

export function FiltersPanel({ genres, filters, maxYear, activeCount, onToggleGenre, onChange, onReset }: Props) {
  const voteOptions =
    filters.minVote && !VOTE_OPTIONS.includes(filters.minVote) ? [...VOTE_OPTIONS, filters.minVote] : VOTE_OPTIONS;

  return (
    <section className={styles.filters} aria-label="Filters">
      <div className={styles.filterBar}>
        <div className={styles.controls}>
          <label className={styles.control}>
            <span className={styles.controlLabel}>Year</span>
            <input
              type="number"
              inputMode="numeric"
              min={1900}
              max={maxYear + 2}
              placeholder="Any"
              value={filters.releaseYear}
              onChange={(e) => onChange({ releaseYear: e.target.value })}
              className={styles.input}
            />
          </label>
          <label className={styles.control}>
            <span className={styles.controlLabel}>Rating</span>
            <select
              value={filters.minVote}
              onChange={(e) => onChange({ minVote: e.target.value })}
              className={styles.input}
            >
              <option value="">Any</option>
              {voteOptions.map((vote) => (
                <option key={vote} value={vote}>
                  {vote}+
                </option>
              ))}
            </select>
          </label>
          <label className={styles.control}>
            <span className={styles.controlLabel}>Sort</span>
            <select value={filters.sortBy} onChange={(e) => onChange({ sortBy: e.target.value })} className={styles.input}>
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className={styles.filterStatus}>
          <span className={styles.activeCount} aria-live="polite">
            {activeCount === 0 ? "No filters" : `${activeCount} ${activeCount === 1 ? "filter" : "filters"} on`}
          </span>
          <button type="button" className={styles.reset} onClick={onReset} disabled={activeCount === 0}>
            <ArrowCounterClockwise weight="bold" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <div className={styles.chips} role="group" aria-label="Genres">
        {genres.length === 0
          ? Array.from({ length: 10 }, (_, i) => <span key={i} className={`${styles.chipSkeleton} skeleton`} />)
          : genres.map((genre) => {
              const active = filters.selectedGenres.includes(genre.id);
              return (
                <button
                  key={genre.id}
                  type="button"
                  className={`${styles.chip} ${active ? styles.chipActive : ""}`}
                  aria-pressed={active}
                  onClick={() => onToggleGenre(genre.id)}
                >
                  {active && <Check weight="bold" aria-hidden="true" />}
                  {genre.name}
                </button>
              );
            })}
      </div>
    </section>
  );
}
