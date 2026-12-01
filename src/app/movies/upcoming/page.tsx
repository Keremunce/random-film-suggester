"use client";

import { MovieCollectionPage } from "../MovieCollectionPage";

export default function UpcomingMoviesPage() {
  return (
    <MovieCollectionPage
      title="Coming soon"
      subtitle="Films arriving in theaters."
      endpoint="/api/upcoming"
      errorMessage="Failed to load upcoming movies."
    />
  );
}
