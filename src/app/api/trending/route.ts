import { NextResponse } from "next/server";
import { tmdbErrorResponse, tmdbFetch, voteOrNull } from "@/lib/tmdb";

type TmdbTrendingItem = {
  id: number;
  media_type: "movie" | "tv" | "person";
  title?: string;
  name?: string;
  poster_path: string | null;
  release_date?: string | null;
  first_air_date?: string | null;
  vote_average?: number | null;
};

export async function GET() {
  try {
    const data = await tmdbFetch<{ results?: TmdbTrendingItem[] }>("/trending/all/week", {
      language: "en-US",
    });

    const results = (data.results || [])
      .filter(
        (item): item is TmdbTrendingItem & { media_type: "movie" | "tv" } =>
          item.media_type === "movie" || item.media_type === "tv",
      )
      .map((item) => ({
        tmdbId: item.id,
        type: item.media_type,
        title: (item.media_type === "movie" ? item.title : item.name) ?? "Untitled",
        posterPath: item.poster_path,
        releaseDate:
          (item.media_type === "movie" ? item.release_date : item.first_air_date) ?? null,
        voteAverage: voteOrNull(item.vote_average),
      }));

    return NextResponse.json({ results });
  } catch (err) {
    return tmdbErrorResponse(err, "Failed to fetch trending");
  }
}
