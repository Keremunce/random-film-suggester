"use client";

import Image from "next/image";
import Link from "next/link";
import { BookmarkSimple } from "@phosphor-icons/react/dist/csr/BookmarkSimple";
import { Shuffle } from "@phosphor-icons/react/dist/csr/Shuffle";
import { Star } from "@phosphor-icons/react/dist/csr/Star";
import { Button, buttonClassName } from "@/components/ui/button";
import type { PickDetail } from "./useTonightsPick";
import styles from "./TonightsPick.module.css";

const BACKDROP_BASE = "https://image.tmdb.org/t/p/w1280";
const POSTER_BASE = "https://image.tmdb.org/t/p/w342";

type Props = {
  detail: PickDetail | null;
  shownKey: string | null;
  loading: boolean;
  canShuffle: boolean;
  isSaved: boolean;
  onShuffle: () => void;
  onToggleSave: (detail: PickDetail) => void;
};

const formatRuntime = (minutes: number | null) =>
  minutes ? `${Math.floor(minutes / 60) ? `${Math.floor(minutes / 60)}h ` : ""}${minutes % 60}m` : null;

export function TonightsPick({ detail, shownKey, loading, canShuffle, isSaved, onShuffle, onToggleSave }: Props) {
  if (!detail) {
    return (
      <section className={styles.hero} aria-busy="true" aria-label="Loading tonight's pick">
        <div className={`${styles.backdrop} skeleton`} />
        <div className={styles.inner}>
          <div className={styles.content}>
            <div className={`${styles.skelLine} skeleton`} style={{ width: "30%" }} />
            <div className={`${styles.skelTitle} skeleton`} />
            <div className={`${styles.skelLine} skeleton`} style={{ width: "80%" }} />
            <div className={`${styles.skelLine} skeleton`} style={{ width: "65%" }} />
          </div>
        </div>
      </section>
    );
  }

  const year = detail.releaseDate ? new Date(detail.releaseDate).getFullYear() : null;
  const runtime = formatRuntime(detail.runtime);
  const art = detail.backdropPath
    ? `${BACKDROP_BASE}${detail.backdropPath}`
    : detail.posterPath
      ? `${POSTER_BASE}${detail.posterPath}`
      : null;
  const href = `/detail/${detail.type}/${detail.tmdbId}`;

  return (
    <section className={styles.hero} aria-labelledby="tonights-pick-title" aria-busy={loading}>
      {art && (
        <Image
          key={shownKey}
          src={art}
          alt=""
          fill
          priority
          sizes="100vw"
          className={`${styles.backdropImage} ${detail.backdropPath ? "" : styles.blurred}`}
        />
      )}
      <div className={styles.scrim} aria-hidden="true" />

      <div className={styles.inner}>
        <div key={shownKey} className={styles.content}>
          <p className={styles.eyebrow}>
            <span className={styles.bulb} aria-hidden="true" />
            Tonight&rsquo;s pick
          </p>
          <h1 id="tonights-pick-title" className={styles.title}>
            {detail.title}
          </h1>
          <p className={styles.meta}>
            {detail.type === "tv" && <span>Series</span>}
            {year && <span>{year}</span>}
            {runtime && <span>{runtime}</span>}
            {detail.voteAverage ? (
              <span className={styles.score}>
                <Star weight="fill" aria-hidden="true" />
                {detail.voteAverage.toFixed(1)}
                <span className="visually-hidden"> out of 10 on TMDB</span>
              </span>
            ) : null}
            {detail.genres.slice(0, 3).map((genre) => (
              <span key={genre.id} className={styles.genre}>
                {genre.name}
              </span>
            ))}
          </p>
          {detail.overview && <p className={styles.overview}>{detail.overview}</p>}

          <div className={styles.actions}>
            <Link href={href} className={buttonClassName("primary", "lg")}>
              View details
            </Link>
            <Button
              variant="secondary"
              size="lg"
              aria-pressed={isSaved}
              onClick={() => onToggleSave(detail)}
            >
              <BookmarkSimple weight={isSaved ? "fill" : "regular"} aria-hidden="true" />
              {isSaved ? "In watchlist" : "Watchlist"}
            </Button>
            {canShuffle && (
              <Button
                variant="ghost"
                size="lg"
                onClick={onShuffle}
                disabled={loading}
                className={styles.shuffle}
                aria-label="Shuffle: pick another title"
              >
                <Shuffle weight="bold" className={loading ? styles.spinning : ""} aria-hidden="true" />
                <span className={styles.shuffleLabel}>Shuffle</span>
              </Button>
            )}
          </div>
        </div>

        {detail.posterPath && detail.backdropPath && (
          <Link key={`poster-${shownKey}`} href={href} className={styles.poster} tabIndex={-1} aria-hidden="true">
            <Image src={`${POSTER_BASE}${detail.posterPath}`} alt="" fill sizes="240px" className={styles.posterImage} />
          </Link>
        )}
      </div>
      <p className="visually-hidden" aria-live="polite">
        {loading ? "Finding another title…" : `Tonight's pick: ${detail.title}`}
      </p>
    </section>
  );
}
