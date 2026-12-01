"use client";

import { useEffect, useRef } from "react";
import {
  buildExploreSnapshot,
  EXPLORE_SNAPSHOT_KEY,
  type DiscoverPage,
  type ExploreFilters,
} from "../exploreState";

const writeSnapshot = (value: unknown) => {
  try {
    sessionStorage.setItem(EXPLORE_SNAPSHOT_KEY, JSON.stringify(value));
  } catch (err) {
    console.error("Failed to save Explore state.", err);
  }
};

/**
 * Keeps filters, loaded results and scroll position in sessionStorage so
 * returning to Explore (e.g. from a detail page) restores where you were.
 */
export function useExplorePersistence(
  filters: ExploreFilters,
  data: DiscoverPage | null,
  restoredScrollY: number | null,
) {
  const scrollYRef = useRef(restoredScrollY ?? 0);
  const latestRef = useRef({ filters, data });

  useEffect(() => {
    latestRef.current = { filters, data };
    writeSnapshot(buildExploreSnapshot(filters, data, scrollYRef.current));
  }, [filters, data]);

  useEffect(() => {
    if (restoredScrollY !== null) {
      let inner = 0;
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => window.scrollTo({ top: restoredScrollY, behavior: "auto" }));
      });
      return () => {
        cancelAnimationFrame(outer);
        cancelAnimationFrame(inner);
      };
    }
  }, [restoredScrollY]);

  useEffect(() => {
    const saveScroll = () => {
      scrollYRef.current = window.scrollY;
    };
    window.addEventListener("scroll", saveScroll, { passive: true });
    return () => {
      saveScroll();
      window.removeEventListener("scroll", saveScroll);
      const { filters: f, data: d } = latestRef.current;
      writeSnapshot(buildExploreSnapshot(f, d, scrollYRef.current));
    };
  }, []);
}
