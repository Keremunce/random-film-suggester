import { Button } from "@/components/ui/button";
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
    <div className={styles.bulkBar} role="region" aria-label="Bulk actions">
      <p className={styles.bulkCount} aria-live="polite">
        {selectedCount} selected
      </p>
      <div className={styles.bulkActions}>
        <Button size="sm" variant="secondary" onClick={onMarkWatched}>
          Mark watched
        </Button>
        <Button size="sm" variant="secondary" onClick={onMarkUnwatched}>
          Mark unwatched
        </Button>
        <Button size="sm" variant="secondary" onClick={onRemoveFromWatchlist} disabled={selectedWatchlistCount === 0}>
          Remove from watchlist
        </Button>
        <Button size="sm" variant="ghost" onClick={onClear}>
          Clear
        </Button>
      </div>
    </div>
  );
}
