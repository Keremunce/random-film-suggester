import Image from "next/image";
import Link from "next/link";
import { DiceFive } from "@phosphor-icons/react/dist/csr/DiceFive";
import { Sparkle } from "@phosphor-icons/react/dist/csr/Sparkle";
import type { MediaItem } from "@/app/context/MovieContext";
import { Button } from "@/components/ui/button";
import styles from "../style.module.css";

const POSTER_BASE = "https://image.tmdb.org/t/p/w342";

type Props = {
  item: MediaItem | null;
  locked: boolean;
  note: string | null;
  allowReroll: boolean;
  diceAnimating: boolean;
  onSuggest: () => void;
  onReroll: () => void;
};

/** "Can't decide?" — one unwatched film from the watchlist per day, one reroll. */
export function SuggestBanner({ item, locked, note, allowReroll, diceAnimating, onSuggest, onReroll }: Props) {
  return (
    <section className={styles.daily} aria-labelledby="daily-title">
      {item ? (
        <div className={styles.pick}>
          <Link href={`/detail/${item.type}/${item.tmdbId}`} className={styles.pickPoster} aria-label={`Open ${item.title}`}>
            <Image
              src={item.posterPath ? `${POSTER_BASE}${item.posterPath}` : "/images/poster-placeholder.svg"}
              alt=""
              fill
              sizes="96px"
              className={styles.pickImage}
            />
          </Link>
          <div className={styles.pickText}>
            <p id="daily-title" className={styles.dailyEyebrow}>
              Today&rsquo;s pick
            </p>
            <h2 className={styles.pickTitle}>
              <Link href={`/detail/${item.type}/${item.tmdbId}`}>{item.title}</Link>
            </h2>
            <p className={styles.pickMeta}>
              {item.type === "movie" ? "Film" : "Series"}
              {item.releaseDate ? ` · ${new Date(item.releaseDate).getFullYear()}` : ""}
            </p>
          </div>
        </div>
      ) : (
        <div className={styles.dailyText}>
          <h2 id="daily-title" className={styles.dailyTitle}>
            Can&rsquo;t decide?
          </h2>
          <p className={styles.dailyCopy}>Matinee picks one unwatched film from your watchlist each day. One reroll allowed.</p>
        </div>
      )}

      <div className={styles.dailyActions}>
        {note && (
          <p className={styles.dailyNote} role="status">
            {note}
          </p>
        )}
        <div className={styles.dailyButtons}>
          {item && (
            <Button
              variant="secondary"
              onClick={onReroll}
              disabled={!allowReroll}
              aria-label="Use your one-time reroll"
              title={allowReroll ? "Use your one reroll" : "Reroll already used"}
            >
              <DiceFive weight="bold" className={diceAnimating ? styles.diceAnimating : ""} aria-hidden="true" />
              Reroll
            </Button>
          )}
          <Button onClick={onSuggest} disabled={locked}>
            <Sparkle weight="fill" aria-hidden="true" />
            {locked ? "Locked for today" : "Pick for me"}
          </Button>
        </div>
      </div>
    </section>
  );
}
