import { NextRequest, NextResponse } from "next/server";
import { isMediaType, isTmdbId, tmdbErrorResponse, tmdbFetch, voteOrNull } from "@/lib/tmdb";

type TmdbGenre = { id: number; name: string };

type TmdbMovieDetail = {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string | null;
  overview: string | null;
  runtime: number | null;
  vote_average: number | null;
  genres?: TmdbGenre[];
  credits?: { crew?: { job: string; name: string }[] };
};

type TmdbTvDetail = {
  id: number;
  name: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date: string | null;
  overview: string | null;
  episode_run_time?: number[];
  vote_average: number | null;
  genres?: TmdbGenre[];
  created_by?: { name: string }[];
};

type NormalizedDetail = {
  tmdbId: number;
  type: "movie" | "tv";
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  overview: string | null;
  runtime: number | null;
  genres: string[];
  voteAverage: number | null;
  creators: string[];
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const mediaType = request.nextUrl.searchParams.get("media_type");
  if (!isMediaType(mediaType)) {
    return NextResponse.json(
      { error: "A valid media_type query parameter is required" },
      { status: 400 },
    );
  }
  if (!isTmdbId(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  try {
    if (mediaType === "movie") {
      const data = await tmdbFetch<TmdbMovieDetail>(`/movie/${id}`, {
        append_to_response: "credits",
      });

      const normalized: NormalizedDetail = {
        tmdbId: data.id,
        type: "movie",
        title: data.title,
        posterPath: data.poster_path,
        backdropPath: data.backdrop_path,
        releaseDate: data.release_date ?? null,
        overview: data.overview ?? null,
        runtime: data.runtime ?? null,
        genres: (data.genres || []).map((g) => g.name),
        voteAverage: voteOrNull(data.vote_average),
        creators: data.credits?.crew?.filter((c) => c.job === "Director").map((c) => c.name) ?? [],
      };
      return NextResponse.json(normalized);
    }

    const tvData = await tmdbFetch<TmdbTvDetail>(`/tv/${id}`);
    const normalizedTv: NormalizedDetail = {
      tmdbId: tvData.id,
      type: "tv",
      title: tvData.name,
      posterPath: tvData.poster_path,
      backdropPath: tvData.backdrop_path,
      releaseDate: tvData.first_air_date ?? null,
      overview: tvData.overview ?? null,
      runtime: tvData.episode_run_time?.[0] ?? null,
      genres: (tvData.genres || []).map((g) => g.name),
      voteAverage: voteOrNull(tvData.vote_average),
      creators: (tvData.created_by || []).map((c) => c.name),
    };
    return NextResponse.json(normalizedTv);
  } catch (err) {
    return tmdbErrorResponse(err, "Failed to fetch media detail");
  }
}
