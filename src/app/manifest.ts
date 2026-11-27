import type { MetadataRoute } from "next";

/** Lets people "Add to Home screen" so Upskill Street opens like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Upskill Street",
    short_name: "Upskill St",
    description: "3 minutes a day to get comfortable with AI at work.",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#E8DCC4",
    theme_color: "#E8DCC4",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
