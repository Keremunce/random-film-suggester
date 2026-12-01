import { NextRequest, NextResponse } from "next/server";
import { isTmdbId, tmdbErrorResponse, tmdbFetch } from "@/lib/tmdb";

type TmdbGenre = { id: number; name: string };
type TmdbMovieDetail = { id: number; genres?: TmdbGenre[] };

const MAX_IDS = 12;

export async function GET(request: NextRequest) {
  const ids = (request.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(isTmdbId)
    .slice(0, MAX_IDS);

  if (ids.length === 0) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = await Promise.all(
      ids.map(async (id) => {
        try {
          const data = await tmdbFetch<TmdbMovieDetail>(`/movie/${id}`, { language: "en-US" });
          return { tmdbId: data.id, genres: data.genres || [] };
        } catch {
          // One missing movie should not fail the whole batch.
          return null;
        }
      }),
    );

    return NextResponse.json({ results: results.filter(Boolean) });
  } catch (err) {
    return tmdbErrorResponse(err, "Failed to fetch movie genres");
  }
}
