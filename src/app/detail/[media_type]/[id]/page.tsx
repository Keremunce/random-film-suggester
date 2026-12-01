"use client";

import React, { useContext, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "@phosphor-icons/react/dist/csr/ArrowLeft";
import { BookmarkSimple } from "@phosphor-icons/react/dist/csr/BookmarkSimple";
import { Check } from "@phosphor-icons/react/dist/csr/Check";
import { Play } from "@phosphor-icons/react/dist/csr/Play";
import { Star } from "@phosphor-icons/react/dist/csr/Star";
import { MovieContext } from "@/app/context/MovieContext";
import { Button, buttonClassName } from "@/components/ui/button";
import { DiscoveryCard } from "@/components/DiscoveryCard";
import { Shelf } from "@/components/Shelf";
import { StarRating } from "@/components/StarRating";
import { StateMessage } from "@/components/StateMessage";
import { findLibraryItem, planMarkWatched, planWatchlistToggle, type MediaActionPlan } from "@/utils/mediaActions";
import { showToast } from "@/utils/showToast";
import styles from "./style.module.css";

type MovieDetail = {
  tmdbId: number;
  type: "movie" | "tv";
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  overview: string | null;
  runtime: number | null;
  voteAverage: number | null;
  genres: { id: number; name: string }[];
  cast: { id: number; name: string; character: string; profilePath: string | null }[];
  providers: { name: string; logoPath: string | null }[];
  trailer?: { key: string; name: string } | null;
  recommendations: {
    tmdbId: number;
    type: "movie" | "tv";
    title: string;
    posterPath: string | null;
    releaseDate: string | null;
    voteAverage: number | null;
  }[];
};

const POSTER_BASE = "https://image.tmdb.org/t/p/w500";
const BACKDROP_BASE = "https://image.tmdb.org/t/p/w1280";
const PROFILE_BASE = "https://image.tmdb.org/t/p/w185";
const PROVIDER_BASE = "https://image.tmdb.org/t/p/w92";

const formatDate = (value: string | null | undefined) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

const formatRuntime = (minutes: number | null) => {
  if (!minutes) return null;
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
};

/** Loads the detail payload; loading/error are derived from the request key. */
function useMediaDetail(mediaType: string, id: string) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; detail: MovieDetail | null; notFound: boolean } | null>(null);
  const key = `${mediaType}/${id}#${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/media-detail/${mediaType}/${id}`, { signal: controller.signal })
      .then(async (res) => {
        if (res.status === 404 || res.status === 400) return setLoaded({ key, detail: null, notFound: true });
        if (!res.ok) throw new Error(String(res.status));
        setLoaded({ key, detail: (await res.json()) as MovieDetail, notFound: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ key, detail: null, notFound: false });
      });
    return () => controller.abort();
  }, [key, mediaType, id]);

  const current = loaded?.key === key ? loaded : null;
  return {
    detail: current?.detail ?? null,
    loading: !current,
    notFound: current?.notFound ?? false,
    retry: () => setAttempt((n) => n + 1),
  };
}

export default function MediaDetailPage() {
  const params = useParams<{ media_type: string; id: string }>();
  const router = useRouter();
  const context = useContext(MovieContext);
  if (!context) throw new Error("MovieContext not found");
  const { state, dispatch } = context;

  const { detail, loading, notFound, retry } = useMediaDetail(params.media_type, params.id);
  const existing = detail ? findLibraryItem(state.items, detail) : undefined;

  const run = ({ action, toast }: MediaActionPlan) => {
    if (action) dispatch(action);
    showToast(toast.message, toast.variant);
  };

  const toggleWatched = () => {
    if (!detail) return;
    if (existing?.status === "watched") {
      dispatch({ type: "REMOVE_ITEM", payload: { id: existing.id } });
      showToast("Removed from your list");
      return;
    }
    run(planMarkWatched(existing, detail));
  };

  const handleRating = (rating: number | null) => {
    if (!existing) return;
    dispatch({ type: "UPDATE_ITEM", payload: { ...existing, rating } });
  };

  if (loading) {
    return (
      <div className={styles.page} aria-busy="true" aria-label="Loading title">
        <div className={styles.hero}>
          <div className={`${styles.backdrop} skeleton`} />
          <div className={styles.heroInner}>
            <div className={`${styles.poster} skeleton`} />
            <div className={styles.heading}>
              <div className={`${styles.skelTitle} skeleton`} />
              <div className={`${styles.skelLine} skeleton`} />
              <div className={`${styles.skelLine} skeleton`} style={{ width: "40%" }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className={styles.statePage}>
        <StateMessage
          tone={notFound ? "neutral" : "error"}
          title={notFound ? "We couldn't find that title" : "This title didn't load"}
          description={notFound ? "It may have been removed from the catalogue." : "Check your connection and try again."}
          action={
            <div className={styles.stateActions}>
              {!notFound && <Button onClick={retry}>Try again</Button>}
              <Link href="/explore" className={buttonClassName("secondary")}>
                Go to Explore
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const year = detail.releaseDate ? new Date(detail.releaseDate).getFullYear() : null;
  const runtime = formatRuntime(detail.runtime);
  const isWatchlist = existing?.status === "watchlist";
  const isWatched = existing?.status === "watched";
  const posterUrl = detail.posterPath ? `${POSTER_BASE}${detail.posterPath}` : "/images/poster-placeholder.svg";
  const typeLabel = detail.type === "movie" ? "Film" : "Series";

  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="title">
        {detail.backdropPath && (
          <Image
            src={`${BACKDROP_BASE}${detail.backdropPath}`}
            alt=""
            fill
            priority
            sizes="100vw"
            className={styles.backdropImage}
          />
        )}
        <div className={styles.scrim} aria-hidden="true" />

        <div className={styles.heroInner}>
          <button
            type="button"
            className={styles.back}
            onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
          >
            <ArrowLeft weight="bold" aria-hidden="true" />
            Back
          </button>

          <div className={styles.poster}>
            <Image src={posterUrl} alt={`${detail.title} poster`} fill priority sizes="(max-width: 767px) 34vw, 280px" className={styles.posterImage} />
          </div>

          <div className={styles.heading}>
            <h1 id="title" className={styles.title}>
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
            </p>
            {detail.genres.length > 0 && (
              <ul className={styles.genres} aria-label="Genres">
                {detail.genres.map((genre) => (
                  <li key={genre.id}>{genre.name}</li>
                ))}
              </ul>
            )}

            <div className={styles.actions}>
              <Button
                variant={existing ? "secondary" : "primary"}
                size="lg"
                aria-pressed={isWatchlist}
                onClick={() => run(planWatchlistToggle(existing, detail))}
              >
                <BookmarkSimple weight={isWatchlist ? "fill" : "bold"} aria-hidden="true" />
                {isWatchlist ? "In watchlist" : isWatched ? "Move to watchlist" : "Add to watchlist"}
              </Button>
              <Button variant="secondary" size="lg" aria-pressed={isWatched} onClick={toggleWatched}>
                <Check weight="bold" aria-hidden="true" />
                {isWatched ? "Watched" : "Mark watched"}
              </Button>
              {detail.trailer && (
                <a
                  href={`https://www.youtube.com/watch?v=${encodeURIComponent(detail.trailer.key)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClassName("ghost", "lg")}
                >
                  <Play weight="fill" aria-hidden="true" />
                  Trailer
                  <span className="visually-hidden"> (opens YouTube in a new tab)</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className={styles.body}>
        <div className={styles.main}>
          <section aria-labelledby="synopsis">
            <h2 id="synopsis" className={styles.blockTitle}>
              Synopsis
            </h2>
            <p className={styles.overview}>{detail.overview || "No synopsis is available for this title yet."}</p>
          </section>

          <section aria-labelledby="cast">
            <h2 id="cast" className={styles.blockTitle}>
              Top cast
            </h2>
            {detail.cast.length === 0 ? (
              <p className={styles.muted}>No cast information yet.</p>
            ) : (
              <ul className={styles.cast}>
                {detail.cast.map((member) => (
                  <li key={member.id} className={styles.castMember}>
                    <div className={styles.castPhoto}>
                      {member.profilePath ? (
                        <Image src={`${PROFILE_BASE}${member.profilePath}`} alt="" fill sizes="96px" className={styles.castImage} />
                      ) : (
                        <span aria-hidden="true">{member.name.charAt(0)}</span>
                      )}
                    </div>
                    <p className={styles.castName}>{member.name}</p>
                    {member.character && <p className={styles.castRole}>{member.character}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className={styles.side}>
          <section className={styles.panel} aria-labelledby="your-copy">
            <h2 id="your-copy" className={styles.panelTitle}>
              Your rating
            </h2>
            {existing ? (
              <>
                <StarRating value={existing.rating} onChange={handleRating} size="lg" label={`Your rating for ${detail.title}`} />
                <dl className={styles.dates}>
                  <div>
                    <dt>Added</dt>
                    <dd>{formatDate(existing.addedAt) ?? "Unknown"}</dd>
                  </div>
                  <div>
                    <dt>Watched</dt>
                    <dd>{formatDate(existing.watchedAt) ?? (isWatched ? "Unknown" : "Not yet")}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className={styles.muted}>Add this {typeLabel.toLowerCase()} to your list to rate it.</p>
            )}
          </section>

          <section className={styles.panel} aria-labelledby="where">
            <h2 id="where" className={styles.panelTitle}>
              Where to watch
            </h2>
            {detail.providers.length === 0 ? (
              <p className={styles.muted}>Not streaming on a US subscription service right now.</p>
            ) : (
              <ul className={styles.providers}>
                {detail.providers.map((provider) => (
                  <li key={provider.name} className={styles.provider}>
                    {provider.logoPath && (
                      <Image src={`${PROVIDER_BASE}${provider.logoPath}`} alt="" width={32} height={32} className={styles.providerLogo} />
                    )}
                    {provider.name}
                  </li>
                ))}
              </ul>
            )}
            <p className={styles.attribution}>Streaming data for the US, via TMDB.</p>
          </section>
        </aside>
      </div>

      <div className={styles.more}>
        <Shelf
          title={`More like ${detail.title}`}
          itemCount={Math.min(detail.recommendations.length, 16)}
          empty={<p className={styles.muted}>No recommendations for this title yet.</p>}
        >
          {detail.recommendations.slice(0, 16).map((item) => {
            const saved = findLibraryItem(state.items, item);
            return (
              <DiscoveryCard
                key={`${item.type}-${item.tmdbId}`}
                item={item}
                isSaved={saved?.status === "watchlist"}
                isWatched={saved?.status === "watched"}
                onOpen={() => router.push(`/detail/${item.type}/${item.tmdbId}`)}
                onWatchlistAction={() => run(planWatchlistToggle(saved, item))}
              />
            );
          })}
        </Shelf>
      </div>
    </div>
  );
}
