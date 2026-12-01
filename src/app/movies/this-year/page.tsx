"use client";

import { useState } from "react";
import { MovieCollectionPage } from "../MovieCollectionPage";

export default function MoviesThisYearPage() {
  const [currentYear] = useState(() => new Date().getFullYear());
  return (
    <MovieCollectionPage
      title={`Released in ${currentYear}`}
      subtitle="This year's films, most popular first."
      endpoint={`/api/discover?primary_release_year=${currentYear}`}
      errorMessage="Failed to load movies this year."
    />
  );
}
