import { NextRequest, NextResponse } from "next/server";
import { isMediaType, isTmdbId, tmdbErrorResponse, tmdbFetch, voteOrNull } from "@/lib/tmdb";

type TmdbGenre = { id: number; name: string };
type TmdbMediaDetail = {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date?: string | null;
  first_air_date?: string | null;
  overview: string | null;
  runtime?: number | null;
  episode_run_time?: number[];
  vote_average: number | null;
  genres?: TmdbGenre[];
  credits?: {
    cast?: { id: number; name: string; character: string; profile_path: string | null }[];
  };
  recommendations?: {
    results?: {
      id: number;
      title?: string;
      name?: string;
      poster_path: string | null;
      release_date?: string | null;
      first_air_date?: string | null;
      vote_average?: number | null;
    }[];
  };
  videos?: {
    results?: { key: string; name: string; site: string; type: string; official?: boolean }[];
  };
  "watch/providers"?: {
    results?: Record<string, { flatrate?: { provider_name: string; logo_path: string | null }[] }>;
  };
};

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ media_type: string; id: string }> },
) {
  const { media_type: mediaType, id } = await params;
  if (!isMediaType(mediaType)) {
    return NextResponse.json({ error: "Invalid media type" }, { status: 400 });
  }
  if (!isTmdbId(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  try {
    // One request instead of four: TMDB appends sub-resources to the detail response.
    const detail = await tmdbFetch<TmdbMediaDetail>(`/${mediaType}/${id}`, {
      language: "en-US",
      append_to_response: "credits,recommendations,watch/providers,videos",
    });

    const pickTitle = (item: { title?: string; name?: string }) =>
      (mediaType === "movie" ? item.title : item.name) ?? "Untitled";
    const pickDate = (item: { release_date?: string | null; first_air_date?: string | null }) =>
      (mediaType === "movie" ? item.release_date : item.first_air_date) ?? null;

    // Prefer an official YouTube trailer; only the video key leaves the server.
    const youtube = (detail.videos?.results ?? []).filter(
      (video) => video.site === "YouTube" && /^[A-Za-z0-9_-]{6,20}$/.test(video.key),
    );
    const trailer =
      youtube.find((v) => v.type === "Trailer" && v.official) ??
      youtube.find((v) => v.type === "Trailer") ??
      youtube.find((v) => v.type === "Teaser") ??
      null;

    return NextResponse.json({
      tmdbId: detail.id,
      type: mediaType,
      title: pickTitle(detail),
      posterPath: detail.poster_path,
      backdropPath: detail.backdrop_path,
      releaseDate: pickDate(detail),
      overview: detail.overview ?? null,
      runtime:
        mediaType === "movie" ? detail.runtime ?? null : detail.episode_run_time?.[0] ?? null,
      voteAverage: voteOrNull(detail.vote_average),
      genres: detail.genres || [],
      cast: (detail.credits?.cast || []).slice(0, 5).map((member) => ({
        id: member.id,
        name: member.name,
        character: member.character,
        profilePath: member.profile_path,
      })),
      providers: (detail["watch/providers"]?.results?.US?.flatrate || []).map((provider) => ({
        name: provider.provider_name,
        logoPath: provider.logo_path,
      })),
      trailer: trailer ? { key: trailer.key, name: trailer.name } : null,
      recommendations: (detail.recommendations?.results || []).map((item) => ({
        tmdbId: item.id,
        type: mediaType,
        title: pickTitle(item),
        posterPath: item.poster_path,
        releaseDate: pickDate(item),
        voteAverage: voteOrNull(item.vote_average),
      })),
    });
  } catch (err) {
    return tmdbErrorResponse(err, "Failed to fetch media detail");
  }
}
