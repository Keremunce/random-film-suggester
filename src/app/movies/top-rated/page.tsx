"use client";

import { MovieCollectionPage } from "../MovieCollectionPage";

export default function TopRatedPage() {
  return (
    <MovieCollectionPage
      title="Top Rated Movies"
      subtitle="The crowd favorites, all time."
      endpoint="/api/top-rated"
      errorMessage="Failed to load top rated movies."
    />
  );
}
