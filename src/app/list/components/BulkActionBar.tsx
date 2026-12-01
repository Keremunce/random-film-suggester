import styles from "../style.module.css";

type Props = {
  selectedCount: number;
  selectedWatchlistCount: number;
  onMarkWatched: () => void;
  onMarkUnwatched: () => void;
  onRemoveFromWatchlist: () => void;
  onClear: () => void;
};

export function BulkActionBar({
  selectedCount,
  selectedWatchlistCount,
  onMarkWatched,
  onMarkUnwatched,
  onRemoveFromWatchlist,
  onClear,
}: Props) {
  return (
    <div className={styles.bulkBar}>
      <p className={styles.bulkCount}>{selectedCount} selected</p>
      <div className={styles.bulkActions}>
        <button type="button" className={styles.bulkButton} onClick={onMarkWatched}>
          Mark as Watched
        </button>
        <button type="button" className={styles.bulkButton} onClick={onMarkUnwatched}>
          Mark as Unwatched
        </button>
        <button
          type="button"
          className={styles.bulkButton}
          onClick={onRemoveFromWatchlist}
          disabled={selectedWatchlistCount === 0}
        >
          Remove from Watchlist
        </button>
        <button type="button" className={styles.bulkButtonGhost} onClick={onClear}>
          Clear selection
        </button>
      </div>
    </div>
  );
}
