import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfig } from "@/lib/supabase/config";

/** A slow sign-in service must not hold up the page. The browser renews the session itself then. */
const PATIENCE = 3000;

/** Keeps the session fresh. Row Level Security, not this file, protects the data. */
export async function proxy(request: NextRequest) {
  const config = supabaseConfig();
  let response = NextResponse.next({ request });
  if (!config) return response;

  const signal = AbortSignal.timeout(PATIENCE);
  const supabase = createServerClient(config.url, config.key, {
    global: { fetch: (input, init) => fetch(input, { ...init, signal }) },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(all, headers) {
        all.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        all.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        // Stops a shared cache from storing one person's session.
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });
  await Promise.race([
    supabase.auth.getClaims().catch(() => null),
    new Promise((resolve) => signal.addEventListener("abort", resolve)),
  ]);
  return response;
}

export const config = {
  matcher: ["/((?!_next/|icons/|data/|sw.js|offline.html|manifest.webmanifest|.*\\.(?:png|svg|ico|jpg|webp)$).*)"],
};
