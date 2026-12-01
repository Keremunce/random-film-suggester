import { NextRequest, NextResponse } from "next/server";
import { tmdbErrorResponse, tmdbFetch, voteOrNull } from "@/lib/tmdb";

interface TMDBResult {
  id: number;
  media_type: "movie" | "tv" | "person";
  title?: string;
  name?: string;
  poster_path: string | null;
  release_date?: string;
  first_air_date?: string;
  overview?: string;
  vote_average?: number;
}

const MAX_QUERY_LENGTH = 200;

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length === 0) {
    return NextResponse.json({ results: [] });
  }
  if (query.length > MAX_QUERY_LENGTH) {
    return NextResponse.json({ error: "Search query is too long" }, { status: 400 });
  }

  try {
    const data = await tmdbFetch<{ results?: TMDBResult[] }>(
      "/search/multi",
      { query, page: 1, include_adult: "false" },
      { revalidate: 60 * 10 },
    );

    const results = (data.results || [])
      .filter(
        (item): item is TMDBResult & { media_type: "movie" | "tv" } =>
          item.media_type === "movie" || item.media_type === "tv",
      )
      .map((item) => ({
        tmdbId: item.id,
        type: item.media_type,
        title: (item.media_type === "movie" ? item.title : item.name) ?? "Untitled",
        posterPath: item.poster_path,
        releaseDate:
          (item.media_type === "movie" ? item.release_date : item.first_air_date) || null,
        overview: item.overview || null,
        voteAverage: voteOrNull(item.vote_average),
      }));

    return NextResponse.json({ results });
  } catch (err) {
    return tmdbErrorResponse(err, "Failed to search");
  }
}
