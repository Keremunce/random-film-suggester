"use client";

import { MovieCollectionPage } from "../MovieCollectionPage";

export default function TopRatedPage() {
  return (
    <MovieCollectionPage
      title="All-time top rated"
      subtitle="The highest-rated films on TMDB."
      endpoint="/api/top-rated"
      errorMessage="Failed to load top rated movies."
    />
  );
}
