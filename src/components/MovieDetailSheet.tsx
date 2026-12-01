"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { Star } from "@phosphor-icons/react/dist/csr/Star";
import { X } from "@phosphor-icons/react/dist/csr/X";
import Link from "next/link";
import { BookmarkSimple } from "@phosphor-icons/react/dist/csr/BookmarkSimple";
import { CheckCircle } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { MovieContext } from "@/app/context/MovieContext";
import { StarRating } from "@/components/StarRating";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Button, buttonClassName } from "@/components/ui/button";
import { showToast } from "@/utils/showToast";
import { generateId } from "@/utils/mediaActions";
import styles from "./MovieDetailSheet.module.css";

export type MovieSummary = {
  tmdbId: number;
  type: "movie" | "tv";
  title: string;
  posterPath: string | null;
  releaseDate: string | null;
};

type MovieDetailApi = {
  tmdbId: number;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  overview: string | null;
  runtime: number | null;
  voteAverage: number | null;
  genres: { id: number; name: string }[];
};

type MediaDetailApi = {
  tmdbId: number;
  type: "movie" | "tv";
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  overview: string | null;
  runtime: number | null;
  genres: string[];
  voteAverage: number | null;
};

type Detail = {
  tmdbId: number;
  type: "movie" | "tv";
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  overview: string | null;
  runtime: number | null;
  voteAverage: number | null;
  genres: string[];
};

type MovieDetailSheetProps = {
  movie: MovieSummary | null;
  open: boolean;
  onClose: () => void;
};

const POSTER_BASE = "https://image.tmdb.org/t/p/w500";
const BACKDROP_BASE = "https://image.tmdb.org/t/p/w1280";


const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 768px)");
    const handleChange = () => setIsMobile(query.matches);
    handleChange();
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);

  return isMobile;
};

const normalizeDetail = (data: MovieDetailApi | MediaDetailApi): Detail => {
  const genres = Array.isArray(data.genres)
    ? data.genres.map((genre) =>
        typeof genre === "string" ? genre : genre.name
      )
    : [];
  const type = "type" in data ? data.type : "movie";
  return {
    tmdbId: data.tmdbId,
    type,
    title: data.title,
    posterPath: data.posterPath,
    backdropPath: data.backdropPath,
    releaseDate: data.releaseDate,
    overview: data.overview,
    runtime: data.runtime,
    voteAverage: data.voteAverage,
    genres,
  };
};

export const MovieDetailSheet = ({ movie, open, onClose }: MovieDetailSheetProps) => {
  const context = useContext(MovieContext);
  if (!context) throw new Error("MovieContext not found");
  const { state, dispatch } = context;

  const [loaded, setLoaded] = useState<{ key: string; detail: Detail | null; error: string | null } | null>(
    null,
  );
  const isMobile = useIsMobile();

  const requestKey = open && movie ? `${movie.type}:${movie.tmdbId}` : null;
  const current = requestKey && loaded?.key === requestKey ? loaded : null;
  const detail = current?.detail ?? null;
  const error = current?.error ?? null;
  const loading = Boolean(requestKey) && !current;

  useEffect(() => {
    if (!requestKey || !movie) return;
    const controller = new AbortController();
    fetch(`/api/media-detail/${movie.type}/${movie.tmdbId}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load detail");
        return res.json() as Promise<MovieDetailApi | MediaDetailApi>;
      })
      .then((data) => setLoaded({ key: requestKey, detail: normalizeDetail(data), error: null }))
      .catch(() => {
        if (controller.signal.aborted) return;
        setLoaded({ key: requestKey, detail: null, error: "Failed to load details. Please try again." });
      });
    return () => controller.abort();
  }, [movie, requestKey]);

  const existing = useMemo(() => {
    if (!detail) return undefined;
    return state.items.find(
      (item) => item.tmdbId === detail.tmdbId && item.type === detail.type,
    );
  }, [detail, state.items]);

  const handleAdd = (status: "watchlist" | "watched") => {
    if (!detail) return;
    if (existing) {
      if (existing.status === status) {
        dispatch({ type: "REMOVE_ITEM", payload: { id: existing.id } });
        showToast("Removed from your list");
        return;
      }
      dispatch({ type: "UPDATE_ITEM", payload: { ...existing, status } });
      showToast(status === "watchlist" ? "Added to Watchlist" : "Marked as Watched");
      return;
    }

    dispatch({
      type: "ADD_ITEM",
      payload: {
        id: generateId(),
        tmdbId: detail.tmdbId,
        type: detail.type,
        title: detail.title,
        posterPath: detail.posterPath,
        releaseDate: detail.releaseDate,
        status,
        rating: null,
        addedAt: new Date().toISOString(),
      },
    });
    showToast(status === "watchlist" ? "Added to Watchlist" : "Marked as Watched");
  };

  const handleRating = (rating: number | null) => {
    if (!existing) return;
    dispatch({ type: "UPDATE_ITEM", payload: { ...existing, rating } });
  };

  const year = detail?.releaseDate ? new Date(detail.releaseDate).getFullYear() : null;
  const posterUrl = detail?.posterPath ? `${POSTER_BASE}${detail.posterPath}` : "/images/poster-placeholder.svg";
  const title = detail?.title ?? movie?.title ?? "";
  const runtime = detail?.runtime
    ? `${Math.floor(detail.runtime / 60) ? `${Math.floor(detail.runtime / 60)}h ` : ""}${detail.runtime % 60}m`
    : null;
  const isWatchlist = existing?.status === "watchlist";
  const isWatched = existing?.status === "watched";

  const content = (
    <div className={styles.content}>
      <div className={styles.cover}>
        {detail?.backdropPath && (
          <Image src={`${BACKDROP_BASE}${detail.backdropPath}`} alt="" fill sizes="920px" className={styles.coverImage} />
        )}
        <div className={styles.coverScrim} aria-hidden="true" />
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
          <X weight="bold" aria-hidden="true" />
        </button>
      </div>

      <div className={styles.body}>
        <div className={styles.poster}>
          {detail ? (
            <Image src={posterUrl} alt="" fill sizes="(max-width: 767px) 30vw, 200px" className={styles.posterImage} />
          ) : (
            <div className={`${styles.posterSkeleton} skeleton`} />
          )}
        </div>

        <div className={styles.info}>
          <h2 className={styles.title}>{title}</h2>
          {detail && (
            <p className={styles.meta}>
              {detail.type === "tv" && <span>Series</span>}
              {year && <span>{year}</span>}
              {runtime && <span>{runtime}</span>}
              {detail.voteAverage ? (
                <span className={styles.score}>
                  <Star weight="fill" aria-hidden="true" />
                  {detail.voteAverage.toFixed(1)}
                </span>
              ) : null}
              {detail.genres.slice(0, 3).map((genre) => (
                <span key={genre} className={styles.genre}>
                  {genre}
                </span>
              ))}
            </p>
          )}

          {loading && (
            <div className={styles.loadingLines} aria-busy="true" aria-label="Loading details">
              <div className="skeleton" />
              <div className="skeleton" />
              <div className="skeleton" />
            </div>
          )}
          {error && <p className={styles.error} role="alert">{error}</p>}

          {detail && (
            <>
              {detail.overview && <p className={styles.overview}>{detail.overview}</p>}

              <div className={styles.actions}>
                <Button
                  variant={existing ? "secondary" : "primary"}
                  aria-pressed={isWatchlist}
                  onClick={() => handleAdd("watchlist")}
                >
                  <BookmarkSimple weight={isWatchlist ? "fill" : "bold"} aria-hidden="true" />
                  {isWatchlist ? "In watchlist" : isWatched ? "Move to watchlist" : "Add to watchlist"}
                </Button>
                <Button variant="secondary" aria-pressed={isWatched} onClick={() => handleAdd("watched")}>
                  <CheckCircle weight={isWatched ? "fill" : "regular"} aria-hidden="true" />
                  {isWatched ? "Watched" : "Mark watched"}
                </Button>
                <Link href={`/detail/${detail.type}/${detail.tmdbId}`} className={buttonClassName("ghost")} onClick={onClose}>
                  Full details
                  <ArrowRight aria-hidden="true" />
                </Link>
              </div>

              {existing && (
                <div className={styles.ratingBlock}>
                  <span className={styles.ratingLabel}>Your rating</span>
                  <StarRating value={existing.rating} onChange={handleRating} size="lg" label={`Your rating for ${detail.title}`} />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
        <DrawerContent label={title}>{content}</DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent label={title}>{content}</DialogContent>
    </Dialog>
  );
};
