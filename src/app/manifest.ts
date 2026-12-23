import type { MetadataRoute } from "next";

/** Makes the site installable, with its own icon and window. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Muslim Productivity App",
    short_name: "Muslim Prod",
    description: "Track salah, Quran, daily goals and Ramadan in one calm place.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f6f6f4",
    theme_color: "#f6f6f4",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "Ramadan", url: "/ramadan" }],
  };
}
