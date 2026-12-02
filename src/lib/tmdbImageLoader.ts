/**
 * next/image loader that serves TMDB artwork straight from TMDB's CDN
 * (image.tmdb.org) at the smallest pre-rendered size that covers the
 * requested width, instead of routing every poster through Vercel Image
 * Optimization (which counts against the hosting plan's quota).
 *
 * next/image keeps doing everything else: lazy loading, srcset/sizes and
 * reserved dimensions for layout stability. CSP already allows
 * image.tmdb.org in img-src.
 */

/** Widths TMDB serves for posters, backdrops and profiles alike. */
export const TMDB_WIDTHS = [92, 154, 185, 300, 342, 500, 780, 1280] as const;

const TMDB_PATTERN = /^https:\/\/image\.tmdb\.org\/t\/p\/[a-z0-9]+(\/[^?#]+)$/i;

/** Smallest TMDB width >= requested; capped at w1280 (never the multi-MB "original"). */
export const tmdbWidthFor = (width: number) =>
  TMDB_WIDTHS.find((candidate) => candidate >= width) ?? TMDB_WIDTHS[TMDB_WIDTHS.length - 1];

type LoaderArgs = { src: string; width: number; quality?: number };

export default function tmdbImageLoader({ src, width }: LoaderArgs): string {
  const match = TMDB_PATTERN.exec(src);
  if (match) return `https://image.tmdb.org/t/p/w${tmdbWidthFor(width)}${match[1]}`;
  // Local assets (e.g. the poster placeholder) are already the right size.
  // The width hint keeps srcset entries distinct and is ignored by static hosting.
  if (src.startsWith("/")) return `${src}?w=${width}`;
  // Anything else is unexpected; return it unchanged rather than proxying it.
  return src;
}
