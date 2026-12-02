import { NextResponse, type NextRequest } from "next/server";
import { clientKey, createRateLimiter } from "@/lib/rateLimit";

/**
 * Per-client rate limits for the TMDB-backed /api routes, sized for one
 * person browsing. Each group has its own bucket, so searching never eats
 * into the budget for loading pages.
 *
 * Limitation: counters live in memory of the serverless instance handling the
 * request. On Vercel, concurrent instances and cold starts each start from
 * zero, so this is an abuse brake, not a guaranteed global quota. See
 * src/lib/rateLimit.ts and the README.
 */
export const RATE_LIMIT_GROUPS = [
  // Debounced typing stays well under this; uncached queries are the costliest.
  { name: "search", match: (path: string) => path.startsWith("/api/search"), limit: 40 },
  // My List's genre filter makes one cached request per saved title.
  { name: "media", match: (path: string) => path.startsWith("/api/media/"), limit: 400 },
  // One call fans out to up to 12 TMDB detail lookups.
  { name: "movie-genres", match: (path: string) => path.startsWith("/api/movie-genres"), limit: 30 },
  // Lists, discover, detail and genres. A home page load is ~8 requests.
  { name: "default", match: () => true, limit: 120 },
] as const;

export const RATE_LIMIT_WINDOW_MS = 60_000;

const limiters = new Map(
  RATE_LIMIT_GROUPS.map((group) => [
    group.name,
    createRateLimiter({ limit: group.limit, windowMs: RATE_LIMIT_WINDOW_MS }),
  ]),
);

export const groupFor = (path: string) => RATE_LIMIT_GROUPS.find((group) => group.match(path))!;

export function proxy(request: NextRequest) {
  const group = groupFor(request.nextUrl.pathname);
  const result = limiters.get(group.name)!(clientKey(request.headers));
  const headers = {
    "RateLimit-Limit": String(result.limit),
    "RateLimit-Remaining": String(result.remaining),
    "RateLimit-Reset": String(Math.max(0, Math.ceil((result.resetAt - Date.now()) / 1000))),
  };

  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      { status: 429, headers: { ...headers, "Retry-After": headers["RateLimit-Reset"] } },
    );
  }

  const response = NextResponse.next();
  for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
  return response;
}

export const config = {
  matcher: "/api/:path*",
};
