import { NextResponse, type NextRequest } from "next/server";
import { clientKey, createRateLimiter } from "@/lib/rateLimit";

/**
 * Per-client limit on the TMDB-backed /api routes, protecting the shared
 * TMDB key quota. Generous enough for the My List genre filter, which issues
 * one request per list item. See src/lib/rateLimit.ts for deployment caveats.
 */
export const API_RATE_LIMIT = { limit: 600, windowMs: 60_000 };

const limiter = createRateLimiter(API_RATE_LIMIT);

export function proxy(request: NextRequest) {
  const result = limiter(clientKey(request.headers));
  const headers = {
    "RateLimit-Limit": String(result.limit),
    "RateLimit-Remaining": String(result.remaining),
    "RateLimit-Reset": String(Math.max(0, Math.ceil((result.resetAt - Date.now()) / 1000))),
  };

  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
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
