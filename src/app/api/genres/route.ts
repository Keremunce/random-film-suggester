import { NextResponse } from "next/server";
import { tmdbErrorResponse, tmdbFetch } from "@/lib/tmdb";

type TmdbGenre = { id: number; name: string };

export async function GET() {
  try {
    const data = await tmdbFetch<{ genres?: TmdbGenre[] }>(
      "/genre/movie/list",
      { language: "en-US" },
      { revalidate: 60 * 60 * 24 },
    );
    return NextResponse.json({ genres: data.genres || [] });
  } catch (err) {
    return tmdbErrorResponse(err, "Failed to fetch genres");
  }
}
