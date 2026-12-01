"use client";

import { useEffect, useMemo, useState } from "react";
import type { MediaItem } from "@/app/context/MovieContext";

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === "string");

/**
 * Lazily loads genres for the given items while `enabled`, caching results
 * per item id. Loading and error state are derived, not stored.
 */
export function useItemGenres(items: MediaItem[], enabled: boolean) {
  const [genresByItemId, setGenresByItemId] = useState<Record<string, string[]>>({});
  const [failedIds, setFailedIds] = useState<ReadonlySet<string>>(() => new Set());

  const pending = useMemo(
    () => (enabled ? items.filter((item) => !genresByItemId[item.id] && !failedIds.has(item.id)) : []),
    [enabled, items, genresByItemId, failedIds],
  );

  useEffect(() => {
    if (pending.length === 0) return;
    const controller = new AbortController();

    const load = async () => {
      const results = await Promise.allSettled(
        pending.map(async (item) => {
          const response = await fetch(`/api/media/${item.tmdbId}?media_type=${item.type}`, {
            signal: controller.signal,
          });
          if (!response.ok) throw new Error(`Failed to load genres for ${item.title}`);
          const data: unknown = await response.json();
          const genres = (data as { genres?: unknown } | null)?.genres;
          if (!isStringArray(genres)) throw new Error(`Invalid genre data for ${item.title}`);
          return { id: item.id, genres };
        }),
      );
      if (controller.signal.aborted) return;

      const loaded: Record<string, string[]> = {};
      const failed: string[] = [];
      results.forEach((result, index) => {
        if (result.status === "fulfilled") loaded[result.value.id] = result.value.genres;
        else failed.push(pending[index].id);
      });

      if (Object.keys(loaded).length > 0) setGenresByItemId((prev) => ({ ...prev, ...loaded }));
      if (failed.length > 0) setFailedIds((prev) => new Set([...prev, ...failed]));
    };

    void load();
    return () => controller.abort();
  }, [pending]);

  const failedCount = enabled ? items.filter((item) => failedIds.has(item.id)).length : 0;

  return {
    genresByItemId,
    loading: pending.length > 0,
    error:
      failedCount > 0
        ? `Could not load genres for ${failedCount} ${failedCount === 1 ? "item" : "items"}.`
        : null,
  };
}
