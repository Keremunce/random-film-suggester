"use client";

import { useEffect, useState } from "react";
import type { Genre } from "../exploreState";

export function useGenreList() {
  const [genres, setGenres] = useState<Genre[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/genres", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Failed to load genres"))))
      .then((data: { genres?: Genre[] }) => setGenres(data.genres || []))
      .catch(() => {
        if (!controller.signal.aborted) setGenres([]);
      });
    return () => controller.abort();
  }, []);

  return genres;
}
