"use client";

import { useEffect } from "react";

/** Only in production, so it never interferes with `npm run dev`. */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {
        // The app works without it; only the offline page is missing.
      });
    }
  }, []);
  return null;
}
