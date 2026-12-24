import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfig } from "@/lib/supabase/config";

/** A slow sign-in service must not hold up the page. The browser renews the session itself then. */
const PATIENCE = 3000;

/** The longest a browser accepts, and what Supabase asks for itself. */
const LONGEST = 400 * 24 * 60 * 60;

/**
 * Safari forgets a cookie written by a page's own script after seven days, and signing in happens
 * in the page. The same cookie sent by the server lasts, so it is sent back on opening a page and
 * when the page asks for it at /auth/keep. Not on Next.js's own requests, which can overlap.
 */
function keepSignedIn(request: NextRequest, response: NextResponse) {
  const opening = request.method === "GET" && request.headers.get("accept")?.includes("text/html");
  if (!opening && request.nextUrl.pathname !== "/auth/keep") return;
  const session = request.cookies.getAll().filter(({ name, value }) => value && /^sb-.+-auth-token(\.\d+)?$/.test(name));
  if (!session.length) return;
  session.forEach(({ name, value }) => response.cookies.set(name, value, { path: "/", sameSite: "lax", maxAge: LONGEST }));
  response.headers.set("Cache-Control", "private, no-store");
}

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
  keepSignedIn(request, response);
  return response;
}

export const config = {
  matcher: ["/((?!_next/|icons/|data/|sw.js|offline.html|manifest.webmanifest|.*\\.(?:png|svg|ico|jpg|webp)$).*)"],
};
