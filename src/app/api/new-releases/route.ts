import { NextResponse } from "next/server";
import { tmdbErrorResponse, tmdbFetch, voteOrNull } from "@/lib/tmdb";

type TmdbMovie = {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string | null;
  vote_average?: number | null;
};

type TmdbTv = {
  id: number;
  name: string;
  poster_path: string | null;
  first_air_date: string | null;
  vote_average?: number | null;
};

export async function GET() {
  try {
    const [movieData, tvData] = await Promise.all([
      tmdbFetch<{ results?: TmdbMovie[] }>("/movie/now_playing", { language: "en-US", page: 1 }),
      tmdbFetch<{ results?: TmdbTv[] }>("/tv/on_the_air", { language: "en-US", page: 1 }),
    ]);

    const movies = (movieData.results || []).map((item) => ({
      tmdbId: item.id,
      type: "movie" as const,
      title: item.title,
      posterPath: item.poster_path,
      releaseDate: item.release_date ?? null,
      voteAverage: voteOrNull(item.vote_average),
    }));

    const series = (tvData.results || []).map((item) => ({
      tmdbId: item.id,
      type: "tv" as const,
      title: item.name,
      posterPath: item.poster_path,
      releaseDate: item.first_air_date ?? null,
      voteAverage: voteOrNull(item.vote_average),
    }));

    const combined = [...movies, ...series].sort((a, b) => {
      const aDate = a.releaseDate ? new Date(a.releaseDate).getTime() : 0;
      const bDate = b.releaseDate ? new Date(b.releaseDate).getTime() : 0;
      return bDate - aDate;
    });

    return NextResponse.json({ results: combined });
  } catch (err) {
    return tmdbErrorResponse(err, "Failed to fetch new releases");
  }
}
