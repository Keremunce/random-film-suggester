import { describe, expect, it } from "vitest";
import tmdbImageLoader, { tmdbWidthFor } from "./tmdbImageLoader";

describe("tmdbImageLoader", () => {
  it("rewrites TMDB URLs to the smallest covering TMDB width", () => {
    const src = "https://image.tmdb.org/t/p/w500/abc.jpg";
    expect(tmdbImageLoader({ src, width: 96 })).toBe("https://image.tmdb.org/t/p/w154/abc.jpg");
    expect(tmdbImageLoader({ src, width: 342 })).toBe("https://image.tmdb.org/t/p/w342/abc.jpg");
    expect(tmdbImageLoader({ src, width: 640 })).toBe("https://image.tmdb.org/t/p/w780/abc.jpg");
  });

  it("never requests TMDB's original size, even for very wide screens", () => {
    expect(tmdbImageLoader({ src: "https://image.tmdb.org/t/p/w1280/bd.jpg", width: 3840 })).toBe(
      "https://image.tmdb.org/t/p/w1280/bd.jpg",
    );
    expect(tmdbWidthFor(10_000)).toBe(1280);
  });

  it("serves local assets as-is with a width hint", () => {
    expect(tmdbImageLoader({ src: "/images/poster-placeholder.svg", width: 256 })).toBe(
      "/images/poster-placeholder.svg?w=256",
    );
  });

  it("leaves unexpected remote URLs unchanged instead of proxying them", () => {
    expect(tmdbImageLoader({ src: "https://example.com/x.jpg", width: 100 })).toBe("https://example.com/x.jpg");
    expect(tmdbImageLoader({ src: "https://image.tmdb.org.evil.com/t/p/w92/x.jpg", width: 100 })).toBe(
      "https://image.tmdb.org.evil.com/t/p/w92/x.jpg",
    );
  });
});
