import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DunyaTalk",
    short_name: "DunyaTalk",
    description: "Free live voice rooms for language practice.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f6fb",
    theme_color: "#2747e6",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
