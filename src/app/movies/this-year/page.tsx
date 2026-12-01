"use client";

import { useState } from "react";
import { MovieCollectionPage } from "../MovieCollectionPage";

export default function MoviesThisYearPage() {
  const [currentYear] = useState(() => new Date().getFullYear());
  return (
    <MovieCollectionPage
      title="Movies This Year"
      subtitle={`Fresh releases from ${currentYear}.`}
      endpoint={`/api/discover?primary_release_year=${currentYear}`}
      errorMessage="Failed to load movies this year."
    />
  );
}
