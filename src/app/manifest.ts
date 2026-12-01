import type { MetadataRoute } from "next";

/** Web app manifest served at /manifest.webmanifest (linked automatically by Next.js). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Media Tracker",
    short_name: "Tracker",
    description: "Your personal movie and TV series tracker",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0d0c0b",
    theme_color: "#0d0c0b",
    categories: ["entertainment"],
    icons: [
      { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/pwa/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
