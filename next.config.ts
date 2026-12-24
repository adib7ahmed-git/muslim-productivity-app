import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const dev = process.env.NODE_ENV === "development";

/**
 * Pages are prerendered, so inline scripts cannot carry a nonce and stay allowed. The rest is
 * closed: the app talks only to itself and Supabase, and no other site can put it in a frame.
 */
const policy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${supabase}${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Tells the screens whether notes by Claude and the assistant in Learn can be offered. The key itself never leaves the server.
  // LEARN_ASSISTANT is "testers" or "everyone". Without a key, or without it, the assistant is not offered.
  env: { AI_NOTES: process.env.ANTHROPIC_API_KEY ? "on" : "", LEARN_ASSISTANT: (process.env.ANTHROPIC_API_KEY && process.env.LEARN_ASSISTANT) || "" },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "Content-Security-Policy", value: policy },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
    ],
  }],
};

export default nextConfig;
