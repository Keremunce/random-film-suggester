import "server-only";
import { NextResponse } from "next/server";

/**
 * Shared server-side TMDB client used by every /api route.
 * Keeps the API key on the server, validates path inputs, applies a
 * request timeout, and turns failures into generic client-facing errors.
 */

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const REQUEST_TIMEOUT_MS = 10_000;
/** TMDB lists and details change slowly; cache upstream responses for an hour. */
const DEFAULT_REVALIDATE_SECONDS = 60 * 60;

export type MediaType = "movie" | "tv";

export class TmdbError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "TmdbError";
  }
}

export const isMediaType = (value: unknown): value is MediaType =>
  value === "movie" || value === "tv";

/** TMDB ids are positive integers. Anything else must never reach the upstream URL. */
export const isTmdbId = (value: unknown): value is string =>
  typeof value === "string" && /^[1-9]\d{0,9}$/.test(value);

export const parsePage = (value: string | null): string => {
  const page = Number(value);
  // TMDB rejects pages above 500.
  return Number.isInteger(page) && page >= 1 && page <= 500 ? String(page) : "1";
};

type QueryValue = string | number | undefined | null;

export async function tmdbFetch<T>(
  path: string,
  params: Record<string, QueryValue> = {},
  { revalidate = DEFAULT_REVALIDATE_SECONDS }: { revalidate?: number } = {},
): Promise<T> {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    throw new Error("TMDB_API_KEY is not configured");
  }

  const query = new URLSearchParams({ api_key: apiKey });
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  }

  const res = await fetch(`${TMDB_BASE_URL}${path}?${query.toString()}`, {
    next: { revalidate },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) {
    // Never forward the upstream body to clients; log only the status and path.
    throw new TmdbError(`TMDB ${path} responded ${res.status}`, res.status);
  }

  return (await res.json()) as T;
}

/**
 * Logs the real cause server-side and returns a generic JSON error.
 * Upstream 404s stay 404; other upstream failures become 502.
 */
export function tmdbErrorResponse(err: unknown, publicMessage: string) {
  console.error(`[tmdb] ${publicMessage}:`, err instanceof Error ? err.message : err);

  let status = 500;
  if (err instanceof TmdbError) {
    status = err.status === 404 ? 404 : 502;
  } else if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
    status = 504;
  }

  return NextResponse.json({ error: publicMessage }, { status });
}

export const voteOrNull = (value: unknown): number | null =>
  typeof value === "number" ? value : null;
