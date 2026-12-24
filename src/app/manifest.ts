import type { MetadataRoute } from "next";

/** Makes the site installable, with its own icon and window. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "NIYYAH",
    short_name: "NIYYAH",
    description: "Live with intention. Prayer, Quran, habits and goals in one calm place.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7f5ef",
    theme_color: "#f7f5ef",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "Prayer", url: "/prayer" }, { name: "Dhikr", url: "/dhikr" }, { name: "Goals and habits", url: "/goals" }, { name: "Ramadan", url: "/ramadan" }],
  };
}
