import { NextRequest, NextResponse } from "next/server";
import { parsePage, tmdbErrorResponse, tmdbFetch, voteOrNull } from "@/lib/tmdb";

type TmdbMovie = {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string | null;
  vote_average?: number | null;
};

export async function GET(request: NextRequest) {
  try {
    const data = await tmdbFetch<{ results?: TmdbMovie[]; total_pages?: number }>(
      "/movie/top_rated",
      { language: "en-US", page: parsePage(request.nextUrl.searchParams.get("page")) },
    );

    const results = (data.results || []).map((item) => ({
      tmdbId: item.id,
      type: "movie" as const,
      title: item.title,
      posterPath: item.poster_path,
      releaseDate: item.release_date ?? null,
      voteAverage: voteOrNull(item.vote_average),
    }));

    return NextResponse.json({ results, total_pages: data.total_pages });
  } catch (err) {
    return tmdbErrorResponse(err, "Failed to fetch top rated");
  }
}
