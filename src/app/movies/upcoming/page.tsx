"use client";

import { MovieCollectionPage } from "../MovieCollectionPage";

export default function UpcomingMoviesPage() {
  return (
    <MovieCollectionPage
      title="Upcoming Movies"
      subtitle="Coming soon to theaters."
      endpoint="/api/upcoming"
      errorMessage="Failed to load upcoming movies."
    />
  );
}
