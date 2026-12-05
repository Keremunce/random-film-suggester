"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { BookmarkSimple } from "@phosphor-icons/react/dist/csr/BookmarkSimple";
import { Check } from "@phosphor-icons/react/dist/csr/Check";
import { Star } from "@phosphor-icons/react/dist/csr/Star";
import styles from "./style.module.css";

export type DiscoveryCardItem = {
  tmdbId: number;
  type: "movie" | "tv";
  title: string;
  posterPath: string | null;
  releaseDate: string | null;
  voteAverage: number | null;
};

interface DiscoveryCardProps {
  item: DiscoveryCardItem;
  isSaved: boolean;
  isWatched?: boolean;
  /**
   * Optional in-page preview (e.g. a sheet). Only plain left clicks use it;
   * Cmd/Ctrl/Shift/middle click and "Open in new tab" follow the real link.
   */
  onOpen?: () => void;
  onWatchlistAction: () => void;
  onMarkWatched?: () => void;
  /** Eager-load posters that are above the fold. */
  priority?: boolean;
}

const POSTER_BASE = "https://image.tmdb.org/t/p/w342";

const formatYear = (date: string | null) => {
  const year = date ? new Date(date).getFullYear() : NaN;
  return Number.isNaN(year) ? null : year;
};

/** True for a plain left click that should stay in-page rather than open a new tab/window. */
const isPlainClick = (event: React.MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export const DiscoveryCard: React.FC<DiscoveryCardProps> = ({
  item,
  isSaved,
  isWatched = false,
  onOpen,
  onWatchlistAction,
  onMarkWatched,
  priority = false,
}) => {
  const posterUrl = item.posterPath ? `${POSTER_BASE}${item.posterPath}` : "/images/poster-placeholder.svg";
  const year = formatYear(item.releaseDate);
  const href = `/detail/${item.type}/${item.tmdbId}`;
  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onOpen || !isPlainClick(event)) return;
    event.preventDefault();
    onOpen();
  };

  return (
    <article className={styles.card}>
      <div className={styles.poster}>
        <Link href={href} className={styles.posterButton} onClick={handleClick} aria-label={`Open ${item.title}`}>
          <Image
            src={posterUrl}
            alt=""
            fill
            priority={priority}
            sizes="(max-width: 480px) 44vw, (max-width: 1024px) 24vw, 200px"
            className={styles.posterImage}
          />
        </Link>
        {(isSaved || isWatched) && (
          <span className={styles.status} aria-hidden="true">
            {isWatched ? <Check weight="bold" /> : <BookmarkSimple weight="fill" />}
          </span>
        )}
        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.action} ${isSaved ? styles.on : ""}`}
            onClick={onWatchlistAction}
            aria-pressed={isSaved}
            aria-label={isSaved ? `Remove ${item.title} from watchlist` : `Add ${item.title} to watchlist`}
            title={isSaved ? "In your watchlist" : "Add to watchlist"}
          >
            <BookmarkSimple weight={isSaved ? "fill" : "bold"} aria-hidden="true" />
          </button>
          {onMarkWatched && (
            <button
              type="button"
              className={`${styles.action} ${isWatched ? styles.on : ""}`}
              onClick={onMarkWatched}
              disabled={isWatched}
              aria-label={isWatched ? `${item.title} is marked as watched` : `Mark ${item.title} as watched`}
              title={isWatched ? "Watched" : "Mark as watched"}
            >
              <Check weight="bold" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      {/* Mouse shortcut to the same destination as the poster link above. */}
      <Link href={href} className={styles.info} onClick={handleClick} tabIndex={-1}>
        <h3 className={styles.title}>{item.title}</h3>
        <span className={styles.meta}>
          {item.type === "tv" && <span className={styles.kind}>Series</span>}
          {year && <span>{year}</span>}
          {item.voteAverage ? (
            <span className={styles.score}>
              <Star weight="fill" aria-hidden="true" />
              {item.voteAverage.toFixed(1)}
            </span>
          ) : null}
        </span>
      </Link>
    </article>
  );
};
