"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MediaItem } from "@/app/context/MovieContext";
import { StarRating } from "@/components/StarRating";
import { BookmarkSimple } from "@phosphor-icons/react/dist/csr/BookmarkSimple";
import { CalendarBlank } from "@phosphor-icons/react/dist/csr/CalendarBlank";
import { Check } from "@phosphor-icons/react/dist/csr/Check";
import { Star } from "@phosphor-icons/react/dist/csr/Star";
import { Trash } from "@phosphor-icons/react/dist/csr/Trash";
import styles from "./style.module.css";

interface MediaCardProps {
  item: MediaItem;
  onUpdate: (item: MediaItem) => void;
  onRemove: (id: string) => void;
  selectable?: boolean;
  selected?: boolean;
  onSelectChange?: (checked: boolean) => void;
}

const POSTER_BASE = "https://image.tmdb.org/t/p/w342";

const formatDate = (value: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

/** A title in the user's library: status, rating, selection and quick actions. */
export const MediaCard: React.FC<MediaCardProps> = ({
  item,
  onUpdate,
  onRemove,
  selectable = false,
  selected = false,
  onSelectChange,
}) => {
  const [ratingOpen, setRatingOpen] = useState(false);
  const ratingRef = useRef<HTMLDivElement>(null);
  const dateTooltipId = useId();
  const watched = item.status === "watched";
  const href = `/detail/${item.type}/${item.tmdbId}`;
  const year = item.releaseDate ? new Date(item.releaseDate).getFullYear() : null;

  // Close the rating popover on outside click or Escape.
  useEffect(() => {
    if (!ratingOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (!ratingRef.current?.contains(event.target as Node)) setRatingOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setRatingOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [ratingOpen]);

  return (
    <article className={`${styles.card} ${selected ? styles.selected : ""}`}>
      <div className={styles.poster}>
        <Link href={href} className={styles.posterLink} aria-label={`Open ${item.title}`}>
          <Image
            src={item.posterPath ? `${POSTER_BASE}${item.posterPath}` : "/images/poster-placeholder.svg"}
            alt=""
            fill
            sizes="(max-width: 480px) 30vw, (max-width: 1024px) 22vw, 200px"
            className={styles.posterImage}
          />
        </Link>

        {selectable && (
          <label className={styles.select}>
            <input
              type="checkbox"
              checked={selected}
              onChange={(e) => onSelectChange?.(e.target.checked)}
              aria-label={`Select ${item.title}`}
            />
            <span className={styles.checkmark} aria-hidden="true">
              <Check weight="bold" />
            </span>
          </label>
        )}

        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.action} ${watched ? styles.on : ""}`}
            onClick={() => onUpdate({ ...item, status: watched ? "watchlist" : "watched" })}
            aria-label={watched ? `Move ${item.title} back to watchlist` : `Mark ${item.title} as watched`}
            title={watched ? "Move back to watchlist" : "Mark as watched"}
          >
            {watched ? <BookmarkSimple weight="bold" aria-hidden="true" /> : <Check weight="bold" aria-hidden="true" />}
          </button>
          <button
            type="button"
            className={styles.action}
            onClick={() => onRemove(item.id)}
            aria-label={`Remove ${item.title} from your list`}
            title="Remove from list"
          >
            <Trash weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className={styles.info}>
        <h3 className={styles.title}>
          <Link href={href} tabIndex={-1}>
            {item.title}
          </Link>
        </h3>
        <p className={styles.meta}>
          <span className={watched ? styles.watched : styles.watchlist}>{watched ? "Watched" : "Watchlist"}</span>
          {year && <span>{year}</span>}
          {item.type === "tv" && <span>Series</span>}
        </p>

        <div className={styles.footer}>
          <div className={styles.rating} ref={ratingRef}>
            <button
              type="button"
              className={styles.rateButton}
              onClick={() => setRatingOpen((open) => !open)}
              aria-haspopup="dialog"
              aria-expanded={ratingOpen}
              aria-label={item.rating === null ? `Rate ${item.title}` : `Rated ${item.rating / 2} of 5. Change rating`}
            >
              {item.rating === null ? (
                <>
                  <Star aria-hidden="true" />
                  Rate
                </>
              ) : (
                <StarRating value={item.rating} onChange={() => {}} size="sm" interactive={false} />
              )}
            </button>
            {ratingOpen && (
              <div className={styles.popover} role="dialog" aria-label={`Rate ${item.title}`}>
                <StarRating
                  value={item.rating}
                  onChange={(rating) => {
                    onUpdate({ ...item, rating });
                    setRatingOpen(false);
                  }}
                  label={`Rating for ${item.title}`}
                />
              </div>
            )}
          </div>

          <span className={styles.dates}>
            <button type="button" className={styles.dateButton} aria-label={`Dates for ${item.title}`} aria-describedby={dateTooltipId}>
              <CalendarBlank aria-hidden="true" />
            </button>
            <span id={dateTooltipId} role="tooltip" className={styles.tooltip}>
              <span>Added {formatDate(item.addedAt) ?? "—"}</span>
              <span>{watched ? `Watched ${formatDate(item.watchedAt) ?? "—"}` : "Not watched yet"}</span>
            </span>
          </span>
        </div>
      </div>
    </article>
  );
};
