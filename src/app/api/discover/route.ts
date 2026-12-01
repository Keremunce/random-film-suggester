import { NextRequest, NextResponse } from "next/server";
import { parsePage, tmdbErrorResponse, tmdbFetch, voteOrNull } from "@/lib/tmdb";

type TmdbMovie = {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string | null;
  vote_average?: number | null;
};

const ALLOWED_SORTS = new Set([
  "popularity.desc",
  "popularity.asc",
  "vote_average.desc",
  "vote_average.asc",
  "primary_release_date.desc",
  "primary_release_date.asc",
]);

const GENRE_LIST = /^\d{1,6}([,|]\d{1,6}){0,19}$/;
const YEAR = /^\d{4}$/;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const withGenres = params.get("with_genres");
  const releaseYear = params.get("primary_release_year");
  const minVoteParam = params.get("vote_average_gte");
  const sortBy = params.get("sort_by") || "popularity.desc";

  if (!ALLOWED_SORTS.has(sortBy)) {
    return NextResponse.json({ error: "Invalid sort_by" }, { status: 400 });
  }
  if (withGenres && !GENRE_LIST.test(withGenres)) {
    return NextResponse.json({ error: "Invalid with_genres" }, { status: 400 });
  }
  if (releaseYear && !YEAR.test(releaseYear)) {
    return NextResponse.json({ error: "Invalid primary_release_year" }, { status: 400 });
  }
  const minVote = minVoteParam ? Number(minVoteParam) : null;
  if (minVote !== null && (!Number.isFinite(minVote) || minVote < 0 || minVote > 10)) {
    return NextResponse.json({ error: "Invalid vote_average_gte" }, { status: 400 });
  }

  try {
    const data = await tmdbFetch<{ results?: TmdbMovie[]; total_pages?: number }>(
      "/discover/movie",
      {
        language: "en-US",
        sort_by: sortBy,
        page: parsePage(params.get("page")),
        include_adult: "false",
        include_video: "false",
        with_genres: withGenres,
        primary_release_year: releaseYear,
        "vote_average.gte": minVote,
      },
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
    return tmdbErrorResponse(err, "Failed to discover movies");
  }
}
