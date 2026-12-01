"use client";

import React from "react";
import Image from "next/image";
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
  onOpen: () => void;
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

  return (
    <article className={styles.card}>
      <div className={styles.poster}>
        <button type="button" className={styles.posterButton} onClick={onOpen} aria-label={`Open ${item.title}`}>
          <Image
            src={posterUrl}
            alt=""
            fill
            priority={priority}
            sizes="(max-width: 480px) 44vw, (max-width: 1024px) 24vw, 200px"
            className={styles.posterImage}
          />
        </button>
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
      {/* Mouse shortcut to the same destination as the poster button above. */}
      <div className={styles.info} onClick={onOpen}>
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
      </div>
    </article>
  );
};
