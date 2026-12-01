"use client";

import React, { useContext, useMemo, useState } from "react";
import Link from "next/link";
import { MovieContext } from "@/app/context/MovieContext";
import { DiscoveryCard } from "@/components/DiscoveryCard";
import { MovieDetailSheet } from "@/components/MovieDetailSheet";
import { Shelf } from "@/components/Shelf";
import { StateMessage } from "@/components/StateMessage";
import { buttonClassName } from "@/components/ui/button";
import { useMediaList, type MediaListItem } from "@/hooks/useMediaList";
import { findLibraryItem, planWatchlistToggle, type MediaSummary } from "@/utils/mediaActions";
import { showToast } from "@/utils/showToast";
import { TonightsPick } from "./home/TonightsPick";
import { useTonightsPick } from "./home/useTonightsPick";
import { useTasteRecommendations } from "./home/useTasteRecommendations";
import styles from "./page.module.css";

const SHELF_SIZE = 16;

export default function HomePage() {
  const context = useContext(MovieContext);
  if (!context) throw new Error("MovieContext not found");
  const { state, dispatch } = context;

  const [currentYear] = useState(() => new Date().getFullYear());
  const [selectedItem, setSelectedItem] = useState<MediaListItem | null>(null);

  const trending = useMediaList("/api/trending", "Couldn't load what's trending.");
  const newReleases = useMediaList("/api/new-releases", "Couldn't load new releases.");
  const thisYear = useMediaList(`/api/discover?primary_release_year=${currentYear}`, "Couldn't load this year's films.");
  const upcoming = useMediaList("/api/upcoming", "Couldn't load upcoming films.");
  const topRated = useMediaList("/api/top-rated", "Couldn't load top rated films.");

  const watchlistMovieIds = useMemo(
    () => state.items.filter((i) => i.status === "watchlist" && i.type === "movie").map((i) => i.tmdbId),
    [state.items],
  );
  const taste = useTasteRecommendations(watchlistMovieIds);

  // Tonight's pick: popular or acclaimed titles the user hasn't watched yet.
  const watchedKeys = useMemo(
    () => new Set(state.items.filter((i) => i.status === "watched").map((i) => `${i.type}:${i.tmdbId}`)),
    [state.items],
  );
  const pool = useMemo(() => {
    const seen = new Set<string>();
    return [...trending.items, ...topRated.items].filter((item) => {
      const key = `${item.type}:${item.tmdbId}`;
      if (!item.posterPath || watchedKeys.has(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [trending.items, topRated.items, watchedKeys]);
  const pick = useTonightsPick(pool);

  const toggleWatchlist = (media: MediaSummary) => {
    const { action, toast } = planWatchlistToggle(findLibraryItem(state.items, media), media);
    if (action) dispatch(action);
    showToast(toast.message, toast.variant);
  };

  const renderCards = (items: MediaListItem[]) =>
    items.slice(0, SHELF_SIZE).map((item) => (
      <DiscoveryCard
        key={`${item.type}-${item.tmdbId}`}
        item={item}
        isSaved={findLibraryItem(state.items, item)?.status === "watchlist"}
        isWatched={findLibraryItem(state.items, item)?.status === "watched"}
        onOpen={() => setSelectedItem(item)}
        onWatchlistAction={() => toggleWatchlist(item)}
      />
    ));

  const heroFailed = !pick.detail && trending.error && topRated.error;

  return (
    <div className={styles.page}>
      {heroFailed ? (
        <div className={styles.heroFallback}>
          <StateMessage
            tone="error"
            title="We couldn't reach the film catalogue"
            description="Check your connection, then try again."
            action={
              <button
                type="button"
                className={buttonClassName("secondary")}
                onClick={() => {
                  trending.retry();
                  topRated.retry();
                }}
              >
                Try again
              </button>
            }
          />
        </div>
      ) : (
        <TonightsPick
          detail={pick.detail}
          shownKey={pick.shownKey}
          loading={pick.loading}
          canShuffle={pick.canShuffle}
          isSaved={pick.detail ? findLibraryItem(state.items, pick.detail)?.status === "watchlist" : false}
          onShuffle={pick.shuffle}
          onToggleSave={toggleWatchlist}
        />
      )}

      <div className={styles.shelves}>
        <Shelf
          title="Trending this week"
          description="What everyone is watching right now"
          itemCount={Math.min(trending.items.length, SHELF_SIZE)}
          loading={trending.loading}
          error={trending.error}
          onRetry={trending.retry}
        >
          {renderCards(trending.items)}
        </Shelf>

        <Shelf
          title="New releases"
          description="Fresh in theaters and on the air"
          itemCount={Math.min(newReleases.items.length, SHELF_SIZE)}
          loading={newReleases.loading}
          error={newReleases.error}
          onRetry={newReleases.retry}
        >
          {renderCards(newReleases.items)}
        </Shelf>

        <Shelf
          title={taste.genres.length ? `For you: ${taste.genres.map((g) => g.name).join(", ")}` : "Picked for your taste"}
          description="Based on the genres in your watchlist"
          itemCount={Math.min(taste.items.length, SHELF_SIZE)}
          loading={taste.loading}
          error={taste.error}
          empty={
            <StateMessage
              compact
              title={taste.enabled ? "No matches yet" : "Save a few films to personalise this row"}
              description={
                taste.enabled
                  ? "Add more films to your watchlist and we'll find similar ones."
                  : "Tap the bookmark on any poster and Matinee will learn what you like."
              }
            />
          }
        >
          {renderCards(taste.items)}
        </Shelf>

        <Shelf
          title={`Released in ${currentYear}`}
          seeAllHref="/movies/this-year"
          itemCount={Math.min(thisYear.items.length, SHELF_SIZE)}
          loading={thisYear.loading}
          error={thisYear.error}
          onRetry={thisYear.retry}
        >
          {renderCards(thisYear.items)}
        </Shelf>

        <Shelf
          title="Coming soon"
          description="Films arriving in theaters"
          seeAllHref="/movies/upcoming"
          itemCount={Math.min(upcoming.items.length, SHELF_SIZE)}
          loading={upcoming.loading}
          error={upcoming.error}
          onRetry={upcoming.retry}
        >
          {renderCards(upcoming.items)}
        </Shelf>

        <Shelf
          title="All-time top rated"
          description="The crowd favourites"
          seeAllHref="/movies/top-rated"
          itemCount={Math.min(topRated.items.length, SHELF_SIZE)}
          loading={topRated.loading}
          error={topRated.error}
          onRetry={topRated.retry}
        >
          {renderCards(topRated.items)}
        </Shelf>

        <aside className={styles.exploreCta}>
          <div>
            <h2 className={styles.ctaTitle}>Looking for something specific?</h2>
            <p className={styles.ctaText}>Search the full catalogue or filter by genre, year and rating.</p>
          </div>
          <Link href="/explore" className={buttonClassName("secondary")}>
            Open Explore
          </Link>
        </aside>
      </div>

      <MovieDetailSheet movie={selectedItem} open={Boolean(selectedItem)} onClose={() => setSelectedItem(null)} />
    </div>
  );
}
